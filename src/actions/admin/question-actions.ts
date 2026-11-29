"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/session";
import type { QuestionScope } from "@/generated/prisma/enums";
import { questionImportBatchSchema } from "@/lib/validation/question";

export async function createQuestionAction(formData: FormData) {
  await requireAdmin();
  const scopeValue = String(formData.get("scope") ?? "PRACTICE_ONLY");
  if (scopeValue !== "PRACTICE_ONLY" && scopeValue !== "EXAM_ONLY") {
    throw new Error("Select a valid question scope.");
  }
  const skill = String(formData.get("skill")) as "READING" | "LISTENING" | "SPEAKING" | "WRITING";
  const questionType = String(formData.get("questionType")) as
    | "COMPLETE_THE_WORDS"
    | "READ_IN_DAILY_LIFE"
    | "READ_ACADEMIC_PASSAGE"
    | "CHOOSE_A_RESPONSE"
    | "CONVERSATION"
    | "ANNOUNCEMENT"
    | "ACADEMIC_TALK"
    | "LISTEN_AND_REPEAT"
    | "TAKE_AN_INTERVIEW"
    | "BUILD_A_SENTENCE"
    | "WRITE_AN_EMAIL"
    | "ACADEMIC_DISCUSSION";

  const options = String(formData.get("options") ?? "")
    .split("|")
    .map((text) => text.trim())
    .filter(Boolean);
  const correctPosition = Number(formData.get("correctPosition") ?? "0");

  if (["READING", "LISTENING"].includes(skill) && (options.length < 2 || !correctPosition)) {
    throw new Error("Objective questions require at least two options and a correct position");
  }

  await prisma.$transaction(async (tx) => {
    const question = await tx.question.create({
      data: {
        prompt: String(formData.get("prompt")),
        instructions: String(formData.get("instructions") || "") || null,
        explanation: String(formData.get("explanation") || "") || null,
        skill,
        questionType,
        scope: scopeValue as QuestionScope,
        difficulty: String(formData.get("difficulty")) as "EASY" | "MEDIUM" | "HARD",
        metadata: {
          source: String(formData.get("source") || ""),
          license: String(formData.get("license") || ""),
          emailTo: String(formData.get("emailTo") || "").trim() || null,
          emailSubject: String(formData.get("emailSubject") || "").trim() || null,
        },
      },
    });

    if (options.length) {
      const createdOptions = await tx.questionOption.createManyAndReturn({
        data: options.map((text, index) => ({
          questionId: question.id,
          text,
          position: index + 1,
        })),
      });
      await tx.question.update({
        where: { id: question.id },
        data: { correctAnswerId: createdOptions[correctPosition - 1]?.id },
      });
    }
  });
  revalidatePath("/admin/question-bank");
}

export async function deleteQuestionAction(formData: FormData) {
  await requireAdmin();
  await prisma.question.delete({ where: { id: String(formData.get("questionId")) } });
  revalidatePath("/admin/question-bank");
}

export async function updateQuestionAction(formData: FormData) {
  await requireAdmin();
  const questionId = String(formData.get("questionId"));
  const prompt = String(formData.get("prompt") ?? "").trim();
  const instructions = String(formData.get("instructions") ?? "").trim();
  const explanation = String(formData.get("explanation") ?? "").trim();
  const scopeValue = String(formData.get("scope") ?? "");
  const difficultyValue = String(formData.get("difficulty"));
  const options = String(formData.get("options") ?? "")
    .split("|")
    .map((text) => text.trim())
    .filter(Boolean);
  const correctPosition = Number(formData.get("correctPosition") ?? "0");

  if (!prompt) throw new Error("Question prompt is required.");
  if (!["EASY", "MEDIUM", "HARD"].includes(difficultyValue)) {
    throw new Error("Select a valid difficulty level.");
  }
  if (scopeValue !== "PRACTICE_ONLY" && scopeValue !== "EXAM_ONLY") {
    throw new Error("Select a valid question scope.");
  }

  await prisma.$transaction(async (tx) => {
    const question = await tx.question.findUnique({
      where: { id: questionId },
      select: {
        id: true,
        skill: true,
        metadata: true,
        sectionQuestions: { select: { questionId: true }, take: 1 },
        studentAnswers: { select: { id: true }, take: 1 },
      },
    });
    if (!question) throw new Error("Question not found.");
    if (question.studentAnswers.length) {
      throw new Error("Questions with student submissions cannot be edited.");
    }
    if (scopeValue === "PRACTICE_ONLY" && question.sectionQuestions.length) {
      throw new Error("Remove this question from its exam before making it practice-only.");
    }
    if (
      ["READING", "LISTENING"].includes(question.skill) &&
      (options.length < 2 || correctPosition < 1 || correctPosition > options.length)
    ) {
      throw new Error("Objective questions require at least two options and a valid correct answer.");
    }
    if (options.length && (correctPosition < 1 || correctPosition > options.length)) {
      throw new Error("Choose a valid correct answer position.");
    }

    const metadata = question.metadata && typeof question.metadata === "object" && !Array.isArray(question.metadata)
      ? question.metadata
      : {};
    await tx.question.update({
      where: { id: questionId },
      data: {
        prompt,
        instructions: instructions || null,
        explanation: explanation || null,
        scope: scopeValue as QuestionScope,
        difficulty: difficultyValue as "EASY" | "MEDIUM" | "HARD",
        correctAnswerId: null,
        metadata: {
          ...metadata,
          emailTo: String(formData.get("emailTo") || "").trim() || null,
          emailSubject: String(formData.get("emailSubject") || "").trim() || null,
        },
      },
    });
    await tx.questionOption.deleteMany({ where: { questionId } });

    let correctAnswerId: string | undefined;
    for (const [index, text] of options.entries()) {
      const option = await tx.questionOption.create({
        data: { questionId, text, position: index + 1 },
      });
      if (correctPosition === index + 1) correctAnswerId = option.id;
    }
    if (correctAnswerId) {
      await tx.question.update({ where: { id: questionId }, data: { correctAnswerId } });
    }
  });
  revalidatePath("/admin/question-bank");
  revalidatePath("/admin/exams");
}

export async function importQuestionsJsonAction(formData: FormData) {
  await requireAdmin();
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(String(formData.get("json")));
  } catch {
    throw new Error("Invalid JSON");
  }
  const parsed = questionImportBatchSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Invalid question import");
  }

  let duplicateCount = 0;
  await prisma.$transaction(async (tx) => {
    for (const item of parsed.data.questions) {
      const existing = await tx.question.findFirst({
        where: { prompt: item.prompt, skill: item.skill, questionType: item.questionType },
      });
      if (existing) {
        duplicateCount++;
        continue;
      }

      const question = await tx.question.create({
        data: {
          prompt: item.prompt,
          skill: item.skill,
          questionType: item.questionType,
          difficulty: item.difficulty,
          explanation: item.explanation,
          metadata: {
            source: item.source,
            license: item.license,
            ...item.metadata,
          },
        },
      });
      if (item.options?.length) {
        const createdOptions = await tx.questionOption.createManyAndReturn({
          data: item.options.map((option, index) => ({
            questionId: question.id,
            text: option.text,
            position: index + 1,
          })),
        });
        if (item.correctOptionPosition) {
          await tx.question.update({
            where: { id: question.id },
            data: { correctAnswerId: createdOptions[item.correctOptionPosition - 1]?.id },
          });
        }
      }
    }
  });
  revalidatePath("/admin/question-bank");
  if (duplicateCount) throw new Error(`${duplicateCount} duplicate question(s) were skipped`);
}
