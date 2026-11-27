"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireSession } from "@/lib/auth/session";
import { scoreObjectiveAttempt } from "@/services/scoring/score-objective-attempt";
import {
  getPracticeExamValidationErrors,
  TOEFL_PRACTICE_SECTIONS,
} from "@/services/exams/toefl-blueprint";
import { moveExamToPosition } from "@/services/exams/exam-order";
import { getSectionStartedAtForResume } from "@/services/exams/section-clock";
import { getStudentQuestionMetadata } from "@/services/exams/student-question-metadata";
import { isPassingSectionResults } from "@/services/practice/sequencing";

export async function createBlueprintExamAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title")).trim();
  if (!title) throw new Error("Exam title is required.");

  await prisma.$transaction(async (tx) => {
    const blueprint = await tx.examBlueprint.upsert({
      where: { version: "2026-v1" },
      create: {
        name: "TOEFL iBT 2026",
        version: "2026-v1",
        description: "Independent TOEFL-format practice blueprint; not an official ETS test.",
        configuration: {
          sections: TOEFL_PRACTICE_SECTIONS,
          estimatedScoreScale: "unofficial",
        },
      },
      update: {
        configuration: {
          sections: TOEFL_PRACTICE_SECTIONS,
          estimatedScoreScale: "unofficial",
        },
      },
    });
    const lastExam = await tx.exam.findFirst({ orderBy: { sequence: "desc" }, select: { sequence: true } });
    const exam = await tx.exam.create({
      data: {
        title,
        sequence: (lastExam?.sequence ?? 0) + 1,
        blueprintId: blueprint.id,
        description: "Original independent TOEFL-format practice exam. Not an official ETS examination.",
        sections: {
          create: TOEFL_PRACTICE_SECTIONS.map((section, index) => ({
            title: section.title,
            skill: section.skill,
            durationSec: section.durationSec,
            position: index + 1,
            instructions: `Complete the ${section.title.toLowerCase()} tasks within the section timer.`,
          })),
        },
      },
    });
    return exam;
  });
  revalidatePath("/admin/exams");
}

export async function publishExamAction(formData: FormData) {
  await requireAdmin();
  const examId = String(formData.get("examId"));
  const publish = String(formData.get("publish")) === "true";
  if (publish) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        sections: {
          orderBy: { position: "asc" },
          include: { questions: { select: { question: { select: { questionType: true, skill: true } } } } },
        },
      },
    });
    if (!exam) throw new Error("Exam not found.");
    const errors = getPracticeExamValidationErrors(exam.sections.map((section) => ({
      skill: section.skill,
      durationSec: section.durationSec,
      position: section.position,
      questionTypes: section.questions.map(({ question }) => question.questionType),
      questionSkills: section.questions.map(({ question }) => question.skill),
    })));
    if (errors.length) throw new Error(errors.join(" "));
  }
  await prisma.exam.update({
    where: { id: examId },
    data: {
      status: publish ? "PUBLISHED" : "DRAFT",
      publishedAt: publish ? new Date() : null,
    },
  });
  revalidatePath("/admin/exams");
  revalidatePath("/exams");
}

export async function updateExamDraftAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Exam title is required.");
  const result = await prisma.exam.updateMany({
    where: { id: String(formData.get("examId")), status: "DRAFT" },
    data: {
      title,
      description: String(formData.get("description") ?? "").trim() || null,
    },
  });
  if (!result.count) throw new Error("Only an existing draft exam can be edited.");
  revalidatePath("/admin/exams");
}

export async function reorderExamAction(formData: FormData) {
  await requireAdmin();
  const examId = String(formData.get("examId") ?? "");
  const position = Number(formData.get("position"));
  if (!examId) throw new Error("Exam ID is required.");

  await prisma.$transaction(async (tx) => {
    const exams = await tx.exam.findMany({
      orderBy: { sequence: "asc" },
      select: { id: true, sequence: true },
    });
    const reordered = moveExamToPosition(exams, examId, position);
    if (reordered.every((exam, index) => exams[index]?.id === exam.id)) return;

    const temporaryStart = exams.reduce((maximum, exam) => Math.max(maximum, exam.sequence), 0) + 1;
    if (temporaryStart + reordered.length - 1 > 2_147_483_647) {
      throw new Error("The exam order is too large to safely update.");
    }

    for (const [index, exam] of reordered.entries()) {
      await tx.exam.update({
        where: { id: exam.id },
        data: { sequence: temporaryStart + index },
      });
    }
    for (const exam of reordered) {
      await tx.exam.update({
        where: { id: exam.id },
        data: { sequence: exam.sequence },
      });
    }
  });

  revalidatePath("/admin/exams");
  revalidatePath("/exams");
  revalidatePath("/admin/progression");
}

export async function deleteExamAction(formData: FormData) {
  await requireAdmin();
  const examId = String(formData.get("examId") ?? "");
  if (!examId) throw new Error("Exam ID is required.");

  await prisma.$transaction(async (tx) => {
    const exam = await tx.exam.findUnique({
      where: { id: examId },
      select: { id: true, attempts: { select: { id: true } } },
    });
    if (!exam) throw new Error("Exam not found.");

    const attemptIds = exam.attempts.map(({ id }) => id);
    if (attemptIds.length) {
      const examXp = await tx.xPTransaction.findMany({
        where: { reason: "mock exam submitted", referenceId: { in: attemptIds } },
        select: { userId: true, amount: true },
      });
      const xpByUser = new Map<string, number>();
      for (const transaction of examXp) {
        xpByUser.set(transaction.userId, (xpByUser.get(transaction.userId) ?? 0) + transaction.amount);
      }

      await tx.speakingSubmission.deleteMany({ where: { attemptId: { in: attemptIds } } });
      await tx.writingSubmission.deleteMany({ where: { attemptId: { in: attemptIds } } });
      await tx.notification.deleteMany({
        where: { link: { in: attemptIds.map((attemptId) => `/exams/results/${attemptId}`) } },
      });
      await tx.xPTransaction.deleteMany({
        where: { reason: "mock exam submitted", referenceId: { in: attemptIds } },
      });

      for (const [userId, amount] of xpByUser) {
        const progress = await tx.studentProgress.findUnique({
          where: { userId },
          select: { totalXp: true },
        });
        if (!progress) continue;

        const totalXp = Math.max(0, progress.totalXp - amount);
        await tx.studentProgress.update({
          where: { userId },
          data: { totalXp, currentLevel: Math.floor(totalXp / 500) + 1 },
        });
      }

      await tx.examAttempt.deleteMany({ where: { id: { in: attemptIds } } });
    }

    await tx.exam.delete({ where: { id: examId } });
  }, { maxWait: 10_000, timeout: 120_000 });

  revalidatePath("/admin/exams");
  revalidatePath("/exams");
  revalidatePath("/dashboard");
  revalidatePath("/admin/analytics");
  revalidatePath("/admin/progression");
}

export async function updateReadingPassageAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  if (!title || !content) throw new Error("Passage title and content are required.");
  await prisma.readingPassage.update({
    where: { id: String(formData.get("passageId")) },
    data: { title, content, wordCount: content.split(/\s+/).length },
  });
  revalidatePath("/admin/exams");
}

export async function updateListeningScriptAction(formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const transcript = String(formData.get("transcript") ?? "").trim();
  const durationSec = Number(formData.get("durationSec"));
  if (!title || !transcript || !Number.isInteger(durationSec) || durationSec < 1) {
    throw new Error("Script title, transcript, and positive duration are required.");
  }
  await prisma.listeningScript.update({
    where: { id: String(formData.get("scriptId")) },
    data: { title, transcript, durationSec },
  });
  revalidatePath("/admin/exams");
}

export async function updateExamVocabularyAction(formData: FormData) {
  await requireAdmin();
  const word = String(formData.get("word") ?? "").trim();
  const definition = String(formData.get("definition") ?? "").trim();
  const examId = String(formData.get("examId"));
  const vocabularyWordId = String(formData.get("vocabularyWordId"));
  const context = String(formData.get("context") ?? "").trim() || null;
  if (!word || !definition) throw new Error("Vocabulary word and definition are required.");
  await prisma.$transaction([
    prisma.vocabularyWord.update({
      where: { id: vocabularyWordId },
      data: {
        word,
        definition,
        partOfSpeech: String(formData.get("partOfSpeech") ?? "").trim() || null,
        exampleSentence: String(formData.get("exampleSentence") ?? "").trim() || null,
        pronunciation: String(formData.get("pronunciation") ?? "").trim() || null,
      },
    }),
    prisma.examVocabulary.update({
      where: { examId_vocabularyWordId: { examId, vocabularyWordId } },
      data: { context },
    }),
  ]);
  revalidatePath("/admin/exams");
}

export async function startExamAction(formData: FormData) {
  const session = await requireSession();
  const examId = String(formData.get("examId"));
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      sections: {
        orderBy: { position: "asc" },
        include: {
          questions: {
            orderBy: { position: "asc" },
            include: {
              question: {
                include: {
                  options: { orderBy: { position: "asc" } },
                  readingPassage: true,
                  listeningScript: { include: { mediaAsset: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!exam || exam.status !== "PUBLISHED") throw new Error("Exam unavailable");
  if (
    getPracticeExamValidationErrors(exam.sections.map((section) => ({
      skill: section.skill,
      durationSec: section.durationSec,
      position: section.position,
      questionTypes: section.questions.map(({ question }) => question.questionType),
      questionSkills: section.questions.map(({ question }) => question.skill),
    }))).length
  ) {
    throw new Error("This exam does not match the complete four-section practice blueprint.");
  }

  const existingAttempt = await prisma.examAttempt.findFirst({
    where: { examId: exam.id, userId: session.sub, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
    select: { id: true },
  });
  if (existingAttempt) redirect(`/exams/${exam.id}/attempt/${existingAttempt.id}`);

  const previousExam = await prisma.exam.findFirst({
    where: { status: "PUBLISHED", sequence: { lt: exam.sequence } },
    orderBy: { sequence: "desc" },
    select: { id: true },
  });
  if (previousExam) {
    const previousAttempts = await prisma.examAttempt.findMany({
      where: { examId: previousExam.id, userId: session.sub, status: "SUBMITTED" },
      select: { sectionResults: { select: { rawScore: true, maxScore: true } } },
    });
    const passedPreviousExam = previousAttempts.some((attempt) => isPassingSectionResults(attempt.sectionResults));
    if (!passedPreviousExam) {
      throw new Error("Score at least 50% on the previous mock exam to unlock this one.");
    }
  }

  const startedAt = new Date();
  const snapshot = {
    examId: exam.id,
    title: exam.title,
    activeSectionIndex: 0,
    activeSectionStartedAt: startedAt.toISOString(),
    activeQuestionIndex: 0,
    reviewQuestionIds: [],
    playedAudioKeys: [],
    sections: exam.sections.map((section) => ({
      id: section.id,
      title: section.title,
      skill: section.skill,
      instructions: section.instructions,
      durationSec: section.durationSec,
      position: section.position,
      questions: section.questions.map((link) => ({
        id: link.question.id,
        prompt: link.question.prompt,
        skill: link.question.skill,
        questionType: link.question.questionType,
        instructions: link.question.instructions,
        passage: link.question.readingPassage
          ? {
              title: link.question.readingPassage.title,
              content: link.question.readingPassage.content,
            }
          : null,
        audioUrl: link.question.listeningScript?.mediaAsset?.secureUrl ?? null,
        audioText: link.question.listeningScript?.transcript ?? null,
        audioKey: link.question.listeningScript?.id ?? null,
        options: link.question.options.map((option) => ({ id: option.id, text: option.text })),
        metadata: getStudentQuestionMetadata({
          questionType: link.question.questionType,
          prompt: link.question.prompt,
          metadata: link.question.metadata,
          passageContent: link.question.readingPassage?.content ?? null,
        }),
      })),
    })),
  };

  const attempt = await prisma.examAttempt.create({
    data: {
      examId: exam.id,
      userId: session.sub,
      expiresAt: new Date(startedAt.getTime() + exam.sections.reduce((sum, section) => sum + section.durationSec, 0) * 1000),
      examSnapshot: snapshot,
    },
  });
  redirect(`/exams/${exam.id}/attempt/${attempt.id}`);
}

type AttemptSnapshot = {
  activeSectionIndex: number;
  activeSectionStartedAt: string;
  activeQuestionIndex?: number;
  reviewQuestionIds?: string[];
  pausedRemainingMs?: number;
  playedAudioKeys?: string[];
  sections: Array<{
    id: string;
    durationSec: number;
    questions: Array<{ id: string; audioKey?: string | null; audioUrl?: string | null; audioText?: string | null }>;
  }>;
};

function getActiveSection(snapshotValue: unknown) {
  if (!snapshotValue || typeof snapshotValue !== "object") {
    throw new Error("Attempt section state is invalid.");
  }
  const snapshot = snapshotValue as AttemptSnapshot;
  const index = snapshot.activeSectionIndex;
  const section = Array.isArray(snapshot.sections) ? snapshot.sections[index] : undefined;
  const startedAt = Date.parse(snapshot.activeSectionStartedAt);
  const pausedRemainingMs = snapshot.pausedRemainingMs;
  if (
    !Number.isInteger(index) ||
    !section ||
    !Number.isFinite(startedAt) ||
    section.durationSec <= 0 ||
    !Array.isArray(section.questions) ||
    (snapshot.activeQuestionIndex !== undefined &&
      (!Number.isInteger(snapshot.activeQuestionIndex) ||
        snapshot.activeQuestionIndex < 0 ||
        snapshot.activeQuestionIndex >= section.questions.length)) ||
    (snapshot.reviewQuestionIds !== undefined &&
      (!Array.isArray(snapshot.reviewQuestionIds) ||
        !snapshot.reviewQuestionIds.every((id) =>
          typeof id === "string" && section.questions.some((question) => question.id === id),
        ))) ||
    (pausedRemainingMs !== undefined &&
      (!Number.isFinite(pausedRemainingMs) ||
        pausedRemainingMs < 0 ||
        pausedRemainingMs > section.durationSec * 1000)) ||
    (snapshot.playedAudioKeys !== undefined &&
      (!Array.isArray(snapshot.playedAudioKeys) ||
        !snapshot.playedAudioKeys.every((key) => typeof key === "string")))
  ) {
    throw new Error("Attempt section state is invalid.");
  }
  return {
    snapshot,
    index,
    section,
    deadline: startedAt + section.durationSec * 1000,
    pausedRemainingMs,
    activeQuestionIndex: snapshot.activeQuestionIndex ?? 0,
    reviewQuestionIds: snapshot.reviewQuestionIds ?? [],
  };
}

export async function saveAnswerAction(formData: FormData) {
  const session = await requireSession();
  const attemptId = String(formData.get("attemptId"));
  const questionId = String(formData.get("questionId"));
  const optionId = String(formData.get("optionId") || "") || null;
  const answerText = String(formData.get("answerText") || "") || null;

  await prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
    });
    if (!attempt) throw new Error("Attempt not available.");
    const { section, deadline, pausedRemainingMs } = getActiveSection(attempt.examSnapshot);
    if (pausedRemainingMs !== undefined) throw new Error("Resume the exam before changing an answer.");
    if (Date.now() >= deadline) throw new Error("This section has ended. Continue to the next section.");
    if (!section.questions.some((question) => question.id === questionId)) {
      throw new Error("Answers can only be changed in the active section.");
    }
    if (optionId) {
      const option = await tx.questionOption.findFirst({ where: { id: optionId, questionId }, select: { id: true } });
      if (!option) throw new Error("That answer option does not belong to this question.");
    }
    await tx.studentAnswer.upsert({
      where: { attemptId_questionId: { attemptId, questionId } },
      create: { attemptId, questionId, optionId, answerText },
      update: { optionId, answerText },
    });
  }, { maxWait: 10_000, timeout: 15_000, isolationLevel: "Serializable" });
}

export async function pauseExamAction(
  attemptId: string,
  activeQuestionIndex: number,
  reviewQuestionIds: string[],
) {
  const session = await requireSession();
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
    });
    if (!attempt) throw new Error("Attempt not available.");
    const { snapshot, section, deadline, pausedRemainingMs } = getActiveSection(attempt.examSnapshot);
    if (pausedRemainingMs !== undefined) throw new Error("This exam is already paused.");
    if (
      !Number.isInteger(activeQuestionIndex) ||
      activeQuestionIndex < 0 ||
      activeQuestionIndex >= section.questions.length ||
      !Array.isArray(reviewQuestionIds) ||
      !reviewQuestionIds.every((id) => section.questions.some((question) => question.id === id))
    ) {
      throw new Error("The current question state is invalid.");
    }
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw new Error("The section timer has ended.");

    await tx.examAttempt.update({
      where: { id: attemptId },
      data: {
        examSnapshot: {
          ...(snapshot as object),
          activeQuestionIndex,
          reviewQuestionIds,
          pausedRemainingMs: remainingMs,
        },
        expiresAt: null,
      },
    });
    return remainingMs;
  }, { maxWait: 10_000, timeout: 15_000, isolationLevel: "Serializable" });
}

export async function resumeExamAction(attemptId: string) {
  const session = await requireSession();
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
    });
    if (!attempt) throw new Error("Attempt not available.");
    const { snapshot, index, section, pausedRemainingMs, activeQuestionIndex, reviewQuestionIds } =
      getActiveSection(attempt.examSnapshot);
    if (pausedRemainingMs === undefined) throw new Error("This exam is not paused.");

    const now = Date.now();
    const activeSectionStartedAt = getSectionStartedAtForResume(section.durationSec, pausedRemainingMs, now);
    const resumedSnapshot = { ...snapshot, activeSectionStartedAt };
    delete resumedSnapshot.pausedRemainingMs;
    const remainingExamMs = pausedRemainingMs +
      snapshot.sections.slice(index + 1).reduce((total, item) => total + item.durationSec * 1000, 0);

    await tx.examAttempt.update({
      where: { id: attemptId },
      data: {
        examSnapshot: resumedSnapshot as object,
        expiresAt: new Date(now + remainingExamMs),
      },
    });
    return {
      activeSectionStartedAt,
      pausedRemainingMs: null,
      activeQuestionIndex,
      reviewQuestionIds,
    };
  }, { maxWait: 10_000, timeout: 15_000, isolationLevel: "Serializable" });
}

export async function markExamAudioPlayedAction(attemptId: string, audioKey: string) {
  const session = await requireSession();
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
    });
    if (!attempt) throw new Error("Attempt not available.");
    const { snapshot, section, deadline, pausedRemainingMs } = getActiveSection(attempt.examSnapshot);
    if (pausedRemainingMs !== undefined) throw new Error("Resume the exam before playing audio.");
    if (Date.now() >= deadline) throw new Error("The section timer has ended.");
    if (!section.questions.some((question) =>
      (question.audioKey === audioKey || question.audioUrl === audioKey) &&
      Boolean(question.audioUrl || question.audioText),
    )) {
      throw new Error("This audio is not part of the active section.");
    }

    const playedAudioKeys = snapshot.playedAudioKeys ?? [];
    if (playedAudioKeys.includes(audioKey)) return { alreadyPlayed: true };
    await tx.examAttempt.update({
      where: { id: attemptId },
      data: {
        examSnapshot: {
          ...(snapshot as object),
          playedAudioKeys: [...playedAudioKeys, audioKey],
        },
      },
    });
    return { alreadyPlayed: false };
  }, { maxWait: 10_000, timeout: 15_000, isolationLevel: "Serializable" });
}

export async function advanceExamSectionAction(attemptId: string) {
  const session = await requireSession();
  const result = await prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
    });
    if (!attempt) throw new Error("Attempt not available.");
    const { snapshot, index, section, deadline, pausedRemainingMs } = getActiveSection(attempt.examSnapshot);
    if (pausedRemainingMs !== undefined) throw new Error("Resume the exam before continuing.");
    if (Date.now() < deadline) {
      const answers = await tx.studentAnswer.findMany({
        where: {
          attemptId,
          questionId: { in: section.questions.map((question) => question.id) },
        },
        select: { questionId: true, optionId: true, answerText: true },
      });
      if (section.questions.some((question) => !answers.some((answer) =>
        answer.questionId === question.id && Boolean(answer.optionId || answer.answerText?.trim()),
      ))) {
        throw new Error("Answer every question in this section or wait for its timer to end.");
      }
    }

    if (index + 1 >= snapshot.sections.length) {
      return { completed: true as const, examId: attempt.examId };
    }
    const nextStartedAt = new Date().toISOString();
    await tx.examAttempt.update({
      where: { id: attemptId },
      data: {
        examSnapshot: {
          ...(snapshot as object),
          activeSectionIndex: index + 1,
          activeSectionStartedAt: nextStartedAt,
          activeQuestionIndex: 0,
          reviewQuestionIds: [],
        },
      },
    });
    return {
      completed: false as const,
      examId: attempt.examId,
      activeSectionIndex: index + 1,
      activeSectionStartedAt: nextStartedAt,
    };
  }, { maxWait: 10_000, timeout: 15_000, isolationLevel: "Serializable" });
  if (result.completed) {
    await submitExamAction(attemptId);
    return { completed: true as const, resultUrl: `/exams/results/${attemptId}` };
  }
  revalidatePath(`/exams/${result.examId}/attempt/${attemptId}`);
  return result;
}

export async function submitExamAction(attemptId: string) {
  const session = await requireSession();
  const attempt = await prisma.examAttempt.findFirst({
    where: { id: attemptId, userId: session.sub, status: "IN_PROGRESS" },
  });
  if (!attempt) throw new Error("Attempt not available.");
  const { snapshot, index, section, deadline, pausedRemainingMs } = getActiveSection(attempt.examSnapshot);
  if (pausedRemainingMs !== undefined) throw new Error("Resume the exam before submitting.");
  if (index !== snapshot.sections.length - 1) throw new Error("Complete the earlier sections first.");
  if (Date.now() < deadline) {
    const answers = await prisma.studentAnswer.findMany({
      where: { attemptId, questionId: { in: section.questions.map((question) => question.id) } },
      select: { questionId: true, optionId: true, answerText: true },
    });
    if (section.questions.some((question) => !answers.some((answer) =>
      answer.questionId === question.id && Boolean(answer.optionId || answer.answerText?.trim()),
    ))) {
      throw new Error("Answer every question or wait for the final section timer.");
    }
  }

  const openResponseQuestions = await prisma.examSectionQuestion.findMany({
    where: { section: { examId: attempt.examId } },
    include: {
      question: {
        select: { id: true, prompt: true, skill: true, questionType: true },
      },
    },
  });
  const savedAnswers = await prisma.studentAnswer.findMany({
    where: { attemptId },
    select: { questionId: true, answerText: true },
  });
  const answerByQuestionId = new Map(savedAnswers.map((answer) => [answer.questionId, answer.answerText]));

  await scoreObjectiveAttempt(attemptId);
  await prisma.$transaction(async (tx) => {
    for (const { question } of openResponseQuestions) {
      const answerText = answerByQuestionId.get(question.id)?.trim();
      if (!answerText) continue;

      if (question.skill === "SPEAKING") {
        const recordingUrl = answerText.startsWith("https://") ? answerText : null;
        await tx.speakingSubmission.upsert({
          where: { attemptId_questionId: { attemptId, questionId: question.id } },
          create: {
            userId: session.sub,
            attemptId,
            questionId: question.id,
            prompt: question.prompt,
            recordingUrl,
            responseText: recordingUrl ? null : answerText,
            status: "PENDING",
          },
          update: {
            prompt: question.prompt,
            recordingUrl,
            responseText: recordingUrl ? null : answerText,
            status: "PENDING",
          },
        });
      } else if (
        question.skill === "WRITING" &&
        question.questionType !== "BUILD_A_SENTENCE" &&
        question.questionType !== "COMPLETE_THE_WORDS"
      ) {
        await tx.writingSubmission.upsert({
          where: { attemptId_questionId: { attemptId, questionId: question.id } },
          create: {
            userId: session.sub,
            attemptId,
            questionId: question.id,
            prompt: question.prompt,
            responseText: answerText,
            status: "PENDING",
          },
          update: {
            prompt: question.prompt,
            responseText: answerText,
            status: "PENDING",
          },
        });
      }
    }
  });
  await prisma.notification.create({
    data: {
      userId: session.sub,
      type: "EXAM",
      title: "Mock exam submitted",
      message: "Your unofficial results are ready.",
      link: `/exams/results/${attemptId}`,
    },
  });
  revalidatePath(`/exams/results/${attemptId}`);
  revalidatePath("/dashboard");
  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
}

export async function saveExamSelfRatingAction(attemptId: string, questionId: string, selfRating: number) {
  const session = await requireSession();
  if (!Number.isInteger(selfRating) || selfRating < 0 || selfRating > 4) {
    throw new Error("Choose a self-rating from 0 to 4.");
  }

  await prisma.$transaction(async (tx) => {
    const attempt = await tx.examAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, status: "SUBMITTED" },
      select: { examId: true },
    });
    if (!attempt) throw new Error("Submitted exam attempt not found.");

    const examQuestion = await tx.examSectionQuestion.findFirst({
      where: { questionId, section: { examId: attempt.examId } },
      select: { question: { select: { skill: true, questionType: true } } },
    });
    if (
      !examQuestion ||
      (examQuestion.question.skill !== "SPEAKING" &&
        !(examQuestion.question.skill === "WRITING" &&
          examQuestion.question.questionType !== "BUILD_A_SENTENCE" &&
          examQuestion.question.questionType !== "COMPLETE_THE_WORDS"))
    ) {
      throw new Error("Only speaking and open-response writing questions can be self-rated.");
    }

    const answer = await tx.studentAnswer.findUnique({
      where: { attemptId_questionId: { attemptId, questionId } },
      select: { id: true },
    });
    if (!answer) throw new Error("Submit a response before rating it.");

    await tx.studentAnswer.update({ where: { id: answer.id }, data: { selfRating } });
  });

  revalidatePath(`/exams/results/${attemptId}`);
}

export async function addQuestionToSectionAction(formData: FormData) {
  await requireAdmin();
  const sectionId = String(formData.get("sectionId"));
  const questionId = String(formData.get("questionId"));
  const position = Number(formData.get("position"));
  if (!position) throw new Error("Question position is required");
  await prisma.$transaction(async (tx) => {
    await tx.examSectionQuestion.create({
      data: { sectionId, questionId, position },
    });
    await tx.question.update({
      where: { id: questionId },
      data: { scope: "EXAM_ONLY" },
    });
  });
  revalidatePath("/admin/exams");
}
