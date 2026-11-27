"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clearSession, setSession } from "@/lib/auth/session";
import {
  AccountDatabaseUnavailableError,
  databaseUnavailableMessage,
  isDatabaseTimeout,
  isTransientDatabaseError,
  logAccountDatabaseFailure,
  readAccountDatabase,
} from "@/lib/auth/account-database";
import { sendEmail } from "@/lib/email/email";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";

function tokenHash(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export type LoginActionState = { status: "error" | null; message: string };

async function findUserByEmail(email: string) {
  return readAccountDatabase(() => prisma.user.findUnique({ where: { email } }));
}

async function runAccountDatabaseOperation<T>(
  operation: () => Promise<T>,
  failureRedirect: string,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof AccountDatabaseUnavailableError || isTransientDatabaseError(error)) {
      if (!(error instanceof AccountDatabaseUnavailableError)) {
        logAccountDatabaseFailure(error);
      }
      redirect(failureRedirect);
    }

    logAccountDatabaseFailure(error);
    throw error;
  }
}

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid registration");

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) throw new Error("An account with this email already exists");

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    },
  });

  const token = crypto.randomBytes(32).toString("base64url");
  await prisma.verificationToken.create({
    data: {
      identifier: `verify:${user.id}`,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
    },
  });
  const verificationAppUrl = process.env.APP_URL ?? "http://localhost:3000";
  const delivery = await sendEmail({
    to: parsed.data.email,
    subject: "Verify your Toafl Help account",
    text: `Verify your account: ${verificationAppUrl}/verify-email?token=${encodeURIComponent(token)}`,
    html: `<p>Verify your Toafl Help account:</p><p><a href="${verificationAppUrl}/verify-email?token=${encodeURIComponent(token)}">Verify email</a></p>`,
  });
  redirect(`/verify-email/pending?delivery=${delivery.delivered ? "sent" : "failed"}`);
}

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { status: "error", message: "Invalid email or password." };

  const bootstrapAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapAdminPassword = process.env.ADMIN_PASSWORD;
  if (
    bootstrapAdminEmail
    && bootstrapAdminPassword
    && parsed.data.email === bootstrapAdminEmail
    && parsed.data.password === bootstrapAdminPassword
  ) {
    const passwordHash = await bcrypt.hash(bootstrapAdminPassword, 12);
    let admin: Awaited<ReturnType<typeof prisma.user.upsert>>;
    try {
      admin = await prisma.user.upsert({
        where: { email: bootstrapAdminEmail },
        create: {
          email: bootstrapAdminEmail,
          passwordHash,
          name: "Platform Administrator",
          role: "ADMIN",
          status: "ACTIVE",
          emailVerifiedAt: new Date(),
        },
        update: {
          role: "ADMIN",
          status: "ACTIVE",
          emailVerifiedAt: new Date(),
        },
      });
    } catch (error) {
      logAccountDatabaseFailure(error);
      return {
        status: "error",
        message: isDatabaseTimeout(error)
          ? "The account database did not respond. Please try again shortly."
          : databaseUnavailableMessage,
      };
    }
    await setSession({ sub: admin.id, role: admin.role, emailVerified: true });
    redirect("/admin/dashboard");
  }

  let user: Awaited<ReturnType<typeof prisma.user.findUnique>>;
  try {
    user = await findUserByEmail(parsed.data.email);
  } catch (error) {
    if (error instanceof AccountDatabaseUnavailableError) {
      return { status: "error", message: error.message };
    }
    throw error;
  }
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return { status: "error", message: "Invalid email or password." };
  }
  if (user.status !== "ACTIVE") return { status: "error", message: "This account is unavailable." };
  if (!user.emailVerifiedAt) redirect("/verify-email/pending?delivery=required");

  await setSession({ sub: user.id, role: user.role, emailVerified: true });
  redirect(user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function verifyEmailAction(token: string) {
  const record = await prisma.verificationToken.findFirst({
    where: {
      tokenHash: tokenHash(token),
      expiresAt: { gt: new Date() },
      identifier: { startsWith: "verify:" },
    },
  });
  if (!record) throw new Error("Invalid or expired verification link");

  const userId = record.identifier.slice("verify:".length);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    }),
    prisma.verificationToken.delete({ where: { id: record.id } }),
  ]);
  redirect("/login?verified=1");
}

export async function resendVerificationEmailAction(formData: FormData) {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
  const failureRedirect = "/verify-email/pending?delivery=unavailable";
  const user = await runAccountDatabaseOperation(
    () => findUserByEmail(parsed.data.email),
    failureRedirect,
  );
  if (!user || user.emailVerifiedAt) redirect("/verify-email/pending?delivery=check");

  const token = crypto.randomBytes(32).toString("base64url");
  await runAccountDatabaseOperation(
    () =>
      prisma.$transaction(async (tx) => {
        await tx.verificationToken.deleteMany({ where: { identifier: `verify:${user.id}` } });
        await tx.verificationToken.create({
          data: {
            identifier: `verify:${user.id}`,
            tokenHash: tokenHash(token),
            expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
          },
        });
      }),
    failureRedirect,
  );
  const verificationAppUrl = process.env.APP_URL ?? "http://localhost:3000";
  const delivery = await sendEmail({
    to: parsed.data.email,
    subject: "Verify your Toafl Help account",
    text: `Verify your account: ${verificationAppUrl}/verify-email?token=${encodeURIComponent(token)}`,
    html: `<p>Verify your Toafl Help account:</p><p><a href="${verificationAppUrl}/verify-email?token=${encodeURIComponent(token)}">Verify email</a></p>`,
  });
  redirect(`/verify-email/pending?delivery=${delivery.delivered ? "sent" : "failed"}`);
}

export async function forgotPasswordAction(formData: FormData) {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Enter a valid email address.");

  const failureRedirect = "/forgot-password?delivery=unavailable";
  const user = await runAccountDatabaseOperation(
    () => findUserByEmail(parsed.data.email),
    failureRedirect,
  );
  let delivery: { delivered: boolean } = { delivered: true };
  if (user) {
    const token = crypto.randomBytes(32).toString("base64url");
    await runAccountDatabaseOperation(
      () => prisma.verificationToken.create({
        data: {
          identifier: `reset:${user.id}`,
          tokenHash: tokenHash(token),
          expiresAt: new Date(Date.now() + 1000 * 60 * 30),
        },
      }),
      failureRedirect,
    );
    const resetAppUrl = process.env.APP_URL ?? "http://localhost:3000";
    delivery = await sendEmail({
      to: parsed.data.email,
      subject: "Reset your Toafl Help password",
      text: `Reset your password: ${resetAppUrl}/reset-password?token=${encodeURIComponent(token)}`,
      html: `<p>Reset your Toafl Help password:</p><p><a href="${resetAppUrl}/reset-password?token=${encodeURIComponent(token)}">Reset password</a></p>`,
    });
  }
  redirect(`/forgot-password?delivery=${delivery.delivered ? "sent" : "failed"}`);
}

export async function resetPasswordAction(formData: FormData) {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Invalid reset");

  const record = await prisma.verificationToken.findFirst({
    where: {
      tokenHash: tokenHash(parsed.data.token),
      expiresAt: { gt: new Date() },
      identifier: { startsWith: "reset:" },
    },
  });
  if (!record) throw new Error("Invalid or expired reset link");

  const userId = record.identifier.slice("reset:".length);
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.verificationToken.deleteMany({
      where: { identifier: `reset:${userId}` },
    }),
  ]);
  redirect("/login");
}
