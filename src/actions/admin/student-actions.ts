"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/session";

export async function updateStudentStatusAction(formData: FormData) {
  await requireAdmin();
  const userId = String(formData.get("userId"));
  const status = String(formData.get("status"));
  if (!["ACTIVE", "SUSPENDED", "DELETED"].includes(status)) {
    throw new Error("Invalid account status");
  }
  await prisma.user.update({
    where: { id: userId },
    data: { status: status as "ACTIVE" | "SUSPENDED" | "DELETED" },
  });
  revalidatePath("/admin/students");
}
