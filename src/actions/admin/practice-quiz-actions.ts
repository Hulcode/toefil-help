"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireSession } from "@/lib/auth/session";
import { isQuizletFlashcardsEmbed, parseQuizletEmbedInput } from "@/services/practice/quizlet-embed";

type QuizActionState = { status: "error" | "success" | null; message: string };
type QuizFields = { title: string; description: string | null; embedUrl: string };

function readQuizFields(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!title) return { success: false as const, message: "Quiz title is required." };
  if (title.length > 120) {
    return { success: false as const, message: "Quiz title must be 120 characters or fewer." };
  }
  if (description.length > 1000) {
    return { success: false as const, message: "Quiz description must be 1000 characters or fewer." };
  }

  let embedUrl: string;
  try {
    embedUrl = parseQuizletEmbedInput(String(formData.get("embedInput") ?? ""));
  } catch (error) {
    if (error instanceof Error) return { success: false as const, message: error.message };
    throw error;
  }

  return {
    success: true as const,
    data: { title, description: description || null, embedUrl } satisfies QuizFields,
  };
}

function revalidateQuizPages() {
  revalidatePath("/admin/quizzes");
  revalidatePath("/practice/quizzes");
  revalidatePath("/practice");
}

export async function createPracticeQuizAction(
  _previousState: QuizActionState,
  formData: FormData,
): Promise<QuizActionState> {
  await requireAdmin();
  const fields = readQuizFields(formData);
  if (!fields.success) return { status: "error", message: fields.message };
  const data = fields.data;
  const existingQuiz = await prisma.practiceQuiz.findUnique({ where: { embedUrl: data.embedUrl } });
  if (existingQuiz) {
    return {
      status: "error",
      message: "This Quizlet embed has already been added. Find it in the managed quizzes below.",
    };
  }

  await prisma.practiceQuiz.create({ data });
  revalidateQuizPages();
  return { status: "success", message: "Quiz added and published." };
}

export async function updatePracticeQuizAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("quizId") ?? "").trim();
  if (!id) throw new Error("Quiz ID is required.");
  const fields = readQuizFields(formData);
  if (!fields.success) throw new Error(fields.message);
  const data = fields.data;

  const duplicate = await prisma.practiceQuiz.findFirst({
    where: { embedUrl: data.embedUrl, id: { not: id } },
    select: { id: true },
  });
  if (duplicate) throw new Error("Another quiz already uses this Quizlet embed.");

  await prisma.practiceQuiz.update({ where: { id }, data });
  revalidateQuizPages();
}

export async function setPracticeQuizPublishedAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("quizId") ?? "").trim();
  const publishedValue = String(formData.get("published") ?? "");
  if (!id) throw new Error("Quiz ID is required.");
  if (publishedValue !== "true" && publishedValue !== "false") throw new Error("Invalid quiz visibility.");

  await prisma.practiceQuiz.update({
    where: { id },
    data: { published: publishedValue === "true" },
  });
  revalidateQuizPages();
}

export async function deletePracticeQuizAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("quizId") ?? "").trim();
  if (!id) throw new Error("Quiz ID is required.");

  await prisma.practiceQuiz.delete({ where: { id } });
  revalidateQuizPages();
}

export async function markPracticeQuizCompletedAction(formData: FormData) {
  const session = await requireSession();
  const quizId = String(formData.get("quizId") ?? "").trim();
  if (!quizId) throw new Error("Quiz ID is required.");

  const publishedActivities = await prisma.practiceQuiz.findMany({
    where: { published: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, embedUrl: true },
  });
  const quizzes = publishedActivities.filter(({ embedUrl }) => !isQuizletFlashcardsEmbed(embedUrl));
  const quizIndex = quizzes.findIndex(({ id }) => id === quizId);
  if (quizIndex < 0) throw new Error("This quiz is not available.");

  if (quizIndex > 0) {
    const previousCompletion = await prisma.practiceQuizCompletion.findUnique({
      where: {
        userId_quizId: {
          userId: session.sub,
          quizId: quizzes[quizIndex - 1].id,
        },
      },
      select: { id: true },
    });
    if (!previousCompletion) throw new Error("Complete the previous quiz to unlock this activity.");
  }

  await prisma.practiceQuizCompletion.upsert({
    where: { userId_quizId: { userId: session.sub, quizId } },
    create: { userId: session.sub, quizId },
    update: {},
  });
  revalidatePath("/practice/quizzes");
  revalidatePath("/practice");
}
