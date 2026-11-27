"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth/session";
import { normalizeResponse } from "@/services/scoring/normalize-response";
import { getPracticeAnswerKey, type PracticeSkill } from "@/services/practice/practice-level";
import { PRACTICE_QUESTIONS_PER_SET } from "@/services/practice/practice-sets";
import { getPracticeSetKey } from "@/services/practice/practice-set-key";
import { isPassingScore } from "@/services/practice/sequencing";
import { recordLearningActivity } from "@/services/gamification/record-learning-activity";
import {
  mergePracticeSelfRating,
  readPracticeSelfRating,
} from "@/services/scoring/practice-self-rating";

type SubmittedWritingAnswer = {
  questionId: string;
  responseText: string;
  tileIndices?: number[];
};

function getMetadataString(metadata: unknown, key: string): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || !(key in metadata)) return null;
  const value = Reflect.get(metadata, key);
  return typeof value === "string" ? value : null;
}

function isPracticeSessionId(value: string) {
  return typeof value === "string" && /^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
}

function validateOwnedSpeakingRecording(userId: string, recordingUrl: string, publicId: string) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName) throw new Error("Speaking recording storage is not configured.");
  if (
    typeof recordingUrl !== "string" ||
    typeof publicId !== "string" ||
    !recordingUrl ||
    !publicId ||
    recordingUrl.length > 2000 ||
    publicId.length > 500
  ) {
    throw new Error("A valid recording is required.");
  }

  let url: URL;
  try {
    url = new URL(recordingUrl);
  } catch {
    throw new Error("The uploaded recording URL is invalid.");
  }
  const allowedPublicIdPrefixes = [
    `speaking/${userId}/`,
    `speaking-recordings/speaking/${userId}/`,
  ];
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    throw new Error("The uploaded recording URL is invalid.");
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "res.cloudinary.com" ||
    !url.pathname.startsWith(`/${cloudName}/video/upload/`) ||
    !allowedPublicIdPrefixes.some((prefix) => publicId.startsWith(prefix)) ||
    !decodedPath.includes(publicId)
  ) {
    throw new Error("The uploaded recording does not belong to this account.");
  }
}

function getWordTiles(metadata: unknown): string[] {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || !("tiles" in metadata)) {
    return [];
  }
  const tiles = Reflect.get(metadata, "tiles");
  return Array.isArray(tiles) ? tiles.filter((tile): tile is string => typeof tile === "string") : [];
}

function getWritingResponse(
  question: { questionType: string; metadata: unknown },
  answer: SubmittedWritingAnswer,
) {
  if (question.questionType !== "BUILD_A_SENTENCE") {
    const responseText = typeof answer.responseText === "string" ? answer.responseText.trim() : "";
    if (responseText.length > 20_000) throw new Error("One or more responses are too long.");
    return { responseText, tileIndices: [] };
  }

  const tiles = getWordTiles(question.metadata);
  const tileIndices = answer.tileIndices ?? [];
  if (
    !Array.isArray(tileIndices) ||
    tileIndices.some((index) => !Number.isInteger(index) || index < 0 || index >= tiles.length) ||
    new Set(tileIndices).size !== tileIndices.length
  ) {
    throw new Error("One or more sentence responses contain invalid tiles.");
  }
  return {
    responseText: tileIndices.map((index) => tiles[index]).join(" "),
    tileIndices,
  };
}

function validateWritingAnswers(answers: SubmittedWritingAnswer[]) {
  if (!Array.isArray(answers) || !answers.length || answers.length > PRACTICE_QUESTIONS_PER_SET) {
    throw new Error(`A writing practice set must contain 1 to ${PRACTICE_QUESTIONS_PER_SET} questions.`);
  }
  if (answers.some((answer) =>
    !answer ||
    typeof answer.questionId !== "string" ||
    typeof answer.responseText !== "string" ||
    (answer.tileIndices !== undefined && !Array.isArray(answer.tileIndices))
  )) {
    throw new Error("This writing practice set contains invalid answers.");
  }
  const questionIds = answers.map((answer) => answer.questionId);
  if (new Set(questionIds).size !== questionIds.length || questionIds.some((id) => !id)) {
    throw new Error("This writing practice set contains invalid questions.");
  }
  return questionIds;
}

type SubmittedPracticeAnswer = {
  questionId: string;
  selectedOptionId: string | null;
  responseText: string | null;
};

type PreparedPracticeAnswer = {
  questionId: string;
  prompt: string;
  selectedOptionId: string | null;
  responseText: string | null;
  userAnswer: string | null;
  correctAnswer: string;
  explanation: string | null;
  isCorrect: boolean;
};

async function loadObjectivePracticeQuestions(skill: PracticeSkill, answers: SubmittedPracticeAnswer[]) {
  if (skill !== "READING" && skill !== "LISTENING") throw new Error("Invalid practice section.");
  if (!Array.isArray(answers) || !answers.length || answers.length > PRACTICE_QUESTIONS_PER_SET) {
    throw new Error(`A practice set must contain 1 to ${PRACTICE_QUESTIONS_PER_SET} questions.`);
  }
  if (answers.some((answer) =>
    !answer ||
    typeof answer.questionId !== "string" ||
    (answer.selectedOptionId !== null && typeof answer.selectedOptionId !== "string") ||
    (answer.responseText !== null && typeof answer.responseText !== "string")
  )) {
    throw new Error("This practice set contains invalid answers.");
  }
  const questionIds = answers.map((answer) => answer.questionId);
  if (new Set(questionIds).size !== questionIds.length || questionIds.some((id) => !id)) {
    throw new Error("This practice set contains invalid questions.");
  }

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds }, skill, scope: "PRACTICE_ONLY" },
    select: {
      id: true,
      prompt: true,
      questionType: true,
      correctAnswerId: true,
      explanation: true,
      metadata: true,
      readingPassageId: true,
      listeningScriptId: true,
      options: { select: { id: true, text: true } },
    },
  });
  if (questions.length !== questionIds.length) {
    throw new Error("One or more questions do not belong to this practice section.");
  }
  const parentIds = new Set(questions.map((question) =>
    skill === "READING" ? question.readingPassageId : question.listeningScriptId,
  ));
  if (parentIds.has(null)) {
    throw new Error("Every question in a practice set must belong to a passage or recording.");
  }

  const questionById = new Map(questions.map((question) => [question.id, question]));
  const prepared = answers.map((answer): PreparedPracticeAnswer => {
    const question = questionById.get(answer.questionId);
    if (!question) throw new Error("Question not found in this practice set.");

    if (question.options.length) {
      if (answer.responseText?.trim()) throw new Error("This question requires choosing an option.");
      const selectedOption = answer.selectedOptionId
        ? question.options.find((option) => option.id === answer.selectedOptionId)
        : null;
      if (answer.selectedOptionId && !selectedOption) {
        throw new Error("Choose one of the available answers.");
      }
      const correctOption = question.options.find((option) => option.id === question.correctAnswerId);
      if (!correctOption) throw new Error("This question is missing a valid answer key.");
      return {
        questionId: question.id,
        prompt: question.prompt,
        selectedOptionId: selectedOption?.id ?? null,
        responseText: null,
        isCorrect: Boolean(selectedOption && selectedOption.id === correctOption.id),
        userAnswer: selectedOption?.text ?? null,
        correctAnswer: correctOption.text,
        explanation: question.explanation,
      };
    }

    if (answer.selectedOptionId) throw new Error("This question requires a written answer.");
    const responseText = answer.responseText?.trim() ?? "";
    if (responseText.length > 2000) throw new Error("Your answer is too long.");
    const answerKey = getPracticeAnswerKey(question.metadata);
    if (!answerKey) throw new Error("This question is missing an answer key.");
    return {
      questionId: question.id,
      prompt: question.prompt,
      selectedOptionId: null,
      responseText: responseText || null,
      isCorrect: Boolean(responseText) && normalizeResponse(responseText) === normalizeResponse(answerKey),
      userAnswer: responseText || null,
      correctAnswer: answerKey,
      explanation: question.explanation,
    };
  });
  return { questionIds, questions, prepared };
}

function getObjectiveDraftKey(userId: string, skill: PracticeSkill, setKey: string) {
  return `${userId}:${skill}:${setKey}`;
}

async function findOrCreateObjectiveDraft(
  tx: Prisma.TransactionClient,
  {
    userId,
    skill,
    setKey,
    setTitle,
    attemptId,
  }: {
    userId: string;
    skill: PracticeSkill;
    setKey: string;
    setTitle: string;
    attemptId?: string;
  },
) {
  if (attemptId) {
    const attempt = await tx.objectivePracticeAttempt.findUnique({ where: { id: attemptId } });
    if (attempt) {
      if (attempt.userId !== userId || attempt.skill !== skill || attempt.setKey !== setKey) {
        throw new Error("This saved practice draft is not available.");
      }
      if (attempt.status !== "DRAFT") throw new Error("This practice set has already been submitted.");
      return attempt;
    }
    if (!/^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i.test(attemptId)) {
      throw new Error("This saved practice draft is invalid.");
    }
    return tx.objectivePracticeAttempt.upsert({
      where: { draftKey: getObjectiveDraftKey(userId, skill, setKey) },
      create: {
        id: attemptId,
        userId,
        skill,
        setKey,
        setTitle,
        draftKey: getObjectiveDraftKey(userId, skill, setKey),
      },
      update: { setTitle },
    });
  }
  const draftKey = getObjectiveDraftKey(userId, skill, setKey);
  return tx.objectivePracticeAttempt.upsert({
    where: { draftKey },
    create: { userId, skill, setKey, setTitle, draftKey },
    update: { setTitle },
  });
}

function validateObjectiveSetDetails(setKey: string, setTitle: string, questionIds: string[]) {
  if (getPracticeSetKey(questionIds) !== setKey) throw new Error("This practice set has changed. Reload the page.");
  const cleanTitle = setTitle.trim();
  if (!cleanTitle || cleanTitle.length > 160) throw new Error("This practice set has an invalid title.");
  return cleanTitle;
}

async function getObjectivePracticeSetKeys(skill: PracticeSkill) {
  let orderedQuestionIds: string[];
  if (skill === "READING") {
    const questions = await prisma.question.findMany({
      where: { skill, scope: "PRACTICE_ONLY" },
      select: { id: true, readingPassageId: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    const questionsByPassage = new Map<string, string[]>();
    for (const question of questions) {
      const passageId = question.readingPassageId ?? "independent";
      const passageQuestions = questionsByPassage.get(passageId) ?? [];
      passageQuestions.push(question.id);
      questionsByPassage.set(passageId, passageQuestions);
    }
    orderedQuestionIds = [...questionsByPassage.values()].flat();
  } else {
    const scripts = await prisma.listeningScript.findMany({
      where: { questions: { some: { skill, scope: "PRACTICE_ONLY" } } },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        questions: {
          where: { skill, scope: "PRACTICE_ONLY" },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: { id: true },
        },
      },
    });
    orderedQuestionIds = scripts.flatMap((script) => script.questions.map(({ id }) => id));
  }

  const setKeys: string[] = [];
  for (let index = 0; index < orderedQuestionIds.length; index += PRACTICE_QUESTIONS_PER_SET) {
    setKeys.push(getPracticeSetKey(orderedQuestionIds.slice(index, index + PRACTICE_QUESTIONS_PER_SET)));
  }
  return setKeys;
}

async function requirePreviousPracticeSetPassed(userId: string, skill: PracticeSkill, setKey: string) {
  const setKeys = await getObjectivePracticeSetKeys(skill);
  const setIndex = setKeys.indexOf(setKey);
  if (setIndex < 0) throw new Error("This practice set has changed. Reload the page.");
  if (setIndex === 0) return;

  const previousAttempts = await prisma.objectivePracticeAttempt.findMany({
    where: { userId, skill, setKey: setKeys[setIndex - 1], status: "SUBMITTED" },
    select: { score: true, maxScore: true },
  });
  if (!previousAttempts.some((attempt) => isPassingScore(attempt.score, attempt.maxScore))) {
    throw new Error(`Score at least 50% on the previous ${skill.toLowerCase()} practice set to unlock this one.`);
  }
}

export async function saveObjectivePracticeDraftAction(
  skill: PracticeSkill,
  setKey: string,
  setTitle: string,
  answers: SubmittedPracticeAnswer[],
  attemptId?: string,
) {
  const session = await requireSession();
  const { questionIds, prepared } = await loadObjectivePracticeQuestions(skill, answers);
  const cleanTitle = validateObjectiveSetDetails(setKey, setTitle, questionIds);
  await requirePreviousPracticeSetPassed(session.sub, skill, setKey);

  const attempt = await prisma.$transaction(async (tx) => {
    const draft = await findOrCreateObjectiveDraft(tx, {
      userId: session.sub,
      skill,
      setKey,
      setTitle: cleanTitle,
      attemptId,
    });
    for (const [position, answer] of prepared.entries()) {
      if (!answer.selectedOptionId && !answer.responseText) {
        await tx.objectivePracticeAnswer.deleteMany({
          where: { attemptId: draft.id, questionId: answer.questionId },
        });
        continue;
      }
      await tx.objectivePracticeAnswer.upsert({
        where: { attemptId_questionId: { attemptId: draft.id, questionId: answer.questionId } },
        create: {
          attemptId: draft.id,
          questionId: answer.questionId,
          position,
          prompt: answer.prompt,
          selectedOptionId: answer.selectedOptionId,
          responseText: answer.responseText,
          userAnswer: answer.userAnswer,
        },
        update: {
          position,
          prompt: answer.prompt,
          selectedOptionId: answer.selectedOptionId,
          responseText: answer.responseText,
          userAnswer: answer.userAnswer,
        },
      });
    }
    return draft;
  }, { maxWait: 10_000, timeout: 30_000 });
  return { attemptId: attempt.id };
}

export async function submitPracticeSetAction(
  skill: PracticeSkill,
  setKey: string,
  setTitle: string,
  answers: SubmittedPracticeAnswer[],
  attemptId?: string,
) {
  const session = await requireSession();
  const { questionIds, questions, prepared } = await loadObjectivePracticeQuestions(skill, answers);
  const cleanTitle = validateObjectiveSetDetails(setKey, setTitle, questionIds);
  await requirePreviousPracticeSetPassed(session.sub, skill, setKey);
  if (attemptId) {
    const submitted = await prisma.objectivePracticeAttempt.findFirst({
      where: { id: attemptId, userId: session.sub, skill, setKey, status: "SUBMITTED" },
      include: { answers: { orderBy: { position: "asc" } } },
    });
    if (submitted) {
      return submitted.answers.map((answer) => ({
        questionId: answer.questionId,
        prompt: answer.prompt,
        isCorrect: answer.isCorrect ?? false,
        userAnswer: answer.userAnswer,
        correctAnswer: answer.correctAnswer ?? "",
        explanation: answer.explanation,
      }));
    }
  }
  const score = prepared.filter((answer) => answer.isCorrect).length;

  await prisma.$transaction(async (tx) => {
    const draft = await findOrCreateObjectiveDraft(tx, {
      userId: session.sub,
      skill,
      setKey,
      setTitle: cleanTitle,
      attemptId,
    });
    for (const [position, answer] of prepared.entries()) {
      await tx.objectivePracticeAnswer.upsert({
        where: { attemptId_questionId: { attemptId: draft.id, questionId: answer.questionId } },
        create: {
          attemptId: draft.id,
          questionId: answer.questionId,
          position,
          prompt: answer.prompt,
          selectedOptionId: answer.selectedOptionId,
          responseText: answer.responseText,
          userAnswer: answer.userAnswer,
          correctAnswer: answer.correctAnswer,
          explanation: answer.explanation,
          isCorrect: answer.isCorrect,
        },
        update: {
          position,
          prompt: answer.prompt,
          selectedOptionId: answer.selectedOptionId,
          responseText: answer.responseText,
          userAnswer: answer.userAnswer,
          correctAnswer: answer.correctAnswer,
          explanation: answer.explanation,
          isCorrect: answer.isCorrect,
        },
      });

      if (answer.isCorrect) continue;
      const question = questions.find(({ id }) => id === answer.questionId);
      if (!question) throw new Error("Question not found in this practice set.");
      const priorMistake = await tx.mistakeRecord.findFirst({
        where: { userId: session.sub, questionId: answer.questionId, understood: false },
        select: { id: true },
      });
      if (priorMistake) {
        await tx.mistakeRecord.update({
          where: { id: priorMistake.id },
          data: {
            studentAnswer: answer.userAnswer,
            correctAnswer: answer.correctAnswer,
            explanation: answer.explanation,
          },
        });
      } else {
        await tx.mistakeRecord.create({
          data: {
            userId: session.sub,
            questionId: question.id,
            originalPrompt: answer.prompt,
            studentAnswer: answer.userAnswer,
            correctAnswer: answer.correctAnswer,
            explanation: answer.explanation,
            skill,
            questionType: question.questionType,
          },
        });
      }
    }

    await tx.objectivePracticeAttempt.update({
      where: { id: draft.id },
      data: {
        status: "SUBMITTED",
        score,
        maxScore: prepared.length,
        submittedAt: new Date(),
        draftKey: null,
      },
    });
    await recordLearningActivity(tx, {
      userId: session.sub,
      type: `${skill}_PRACTICE`,
      referenceId: setKey,
      score,
      maxScore: prepared.length,
    });
  }, { maxWait: 10_000, timeout: 30_000 });

  revalidatePath("/practice/history");
  revalidatePath("/practice/mistakes");
  revalidatePath("/dashboard");
  return prepared.map((answer) => ({
    questionId: answer.questionId,
    prompt: answer.prompt,
    isCorrect: answer.isCorrect,
    userAnswer: answer.userAnswer,
    correctAnswer: answer.correctAnswer,
    explanation: answer.explanation,
  }));
}

export async function saveWritingPracticeDraftAction(
  practiceSessionId: string,
  answers: SubmittedWritingAnswer[],
) {
  const session = await requireSession();
  if (!isPracticeSessionId(practiceSessionId)) throw new Error("This writing practice session is invalid.");
  const questionIds = validateWritingAnswers(answers);

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds }, skill: "WRITING", scope: "PRACTICE_ONLY" },
    select: { id: true, prompt: true, questionType: true, metadata: true },
  });
  if (questions.length !== questionIds.length) {
    throw new Error("One or more questions do not belong to writing practice.");
  }

  const questionById = new Map(questions.map((question) => [question.id, question]));
  await prisma.$transaction(async (tx) => {
    for (const answer of answers) {
      const question = questionById.get(answer.questionId);
      if (!question) throw new Error("Question not found in this writing set.");
      const response = getWritingResponse(question, answer);
      if (!response.responseText) {
        await tx.writingSubmission.deleteMany({
          where: {
            userId: session.sub,
            practiceSessionId,
            questionId: question.id,
            status: "DRAFT",
          },
        });
        continue;
      }

      const existing = await tx.writingSubmission.findUnique({
        where: {
          userId_practiceSessionId_questionId: {
            userId: session.sub,
            practiceSessionId,
            questionId: question.id,
          },
        },
        select: { id: true, status: true },
      });
      if (existing && existing.status !== "DRAFT") {
        throw new Error("This writing response has already been submitted for review.");
      }
      if (existing) {
        const updated = await tx.writingSubmission.updateMany({
          where: { id: existing.id, userId: session.sub, status: "DRAFT" },
          data: {
            prompt: question.prompt,
            responseText: response.responseText,
            metadata: { tileIndices: response.tileIndices },
          },
        });
        if (updated.count !== 1) throw new Error("This writing response is no longer a draft.");
      } else {
        await tx.writingSubmission.create({
          data: {
            userId: session.sub,
            practiceSessionId,
            questionId: question.id,
            prompt: question.prompt,
            responseText: response.responseText,
            status: "DRAFT",
            metadata: { tileIndices: response.tileIndices },
          },
        });
      }
    }
  });
}

export async function submitWritingPracticeSetAction(
  practiceSessionId: string,
  answers: SubmittedWritingAnswer[],
) {
  const session = await requireSession();
  if (!isPracticeSessionId(practiceSessionId)) throw new Error("This writing practice session is invalid.");
  const questionIds = validateWritingAnswers(answers);

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds }, skill: "WRITING", scope: "PRACTICE_ONLY" },
    select: {
      id: true,
      prompt: true,
      questionType: true,
      explanation: true,
      metadata: true,
    },
  });
  if (questions.length !== questionIds.length) {
    throw new Error("One or more questions do not belong to writing practice.");
  }

  const questionById = new Map(questions.map((question) => [question.id, question]));
  const submittedAnswers = answers.map((answer) => {
    const question = questionById.get(answer.questionId);
    if (!question) throw new Error("Question not found in this writing set.");
    const response = getWritingResponse(question, answer);
    if (!response.responseText) throw new Error("Answer every writing question before submitting for feedback.");
    const correctAnswer = getPracticeAnswerKey(question.metadata) ??
      getMetadataString(question.metadata, "sampleResponse");
    if (!correctAnswer) throw new Error("This writing question is missing a sample answer.");

    return {
      question,
      responseText: response.responseText,
      tileIndices: response.tileIndices,
      correctAnswer,
      explanation: question.explanation,
      answerGuidance: getMetadataString(question.metadata, "answerGuidance"),
      isExact: question.questionType === "BUILD_A_SENTENCE"
        ? normalizeResponse(response.responseText) === normalizeResponse(correctAnswer)
        : null,
    };
  });

  const savedSubmissions = await prisma.$transaction(async (tx) => {
    const saved: Array<{ id: string; questionId: string; metadata: unknown }> = [];
    for (const answer of submittedAnswers) {
      const existing = await tx.writingSubmission.findUnique({
        where: {
          userId_practiceSessionId_questionId: {
            userId: session.sub,
            practiceSessionId,
            questionId: answer.question.id,
          },
        },
        select: { id: true, status: true },
      });
      if (existing && existing.status !== "DRAFT") {
        throw new Error("This writing set has already been submitted for review.");
      }
      if (existing) {
        const metadata = { tileIndices: answer.tileIndices, autoMark: answer.isExact };
        const updated = await tx.writingSubmission.updateMany({
          where: { id: existing.id, userId: session.sub, status: "DRAFT" },
          data: {
            prompt: answer.question.prompt,
            responseText: answer.responseText,
            status: "PENDING",
            metadata,
          },
        });
        if (updated.count !== 1) throw new Error("This writing response is no longer a draft.");
        saved.push({ id: existing.id, questionId: answer.question.id, metadata });
      } else {
        const submission = await tx.writingSubmission.create({
          data: {
            userId: session.sub,
            practiceSessionId,
            questionId: answer.question.id,
            prompt: answer.question.prompt,
            responseText: answer.responseText,
            status: "PENDING",
            metadata: { tileIndices: answer.tileIndices, autoMark: answer.isExact },
          },
          select: { id: true, metadata: true },
        });
        saved.push({
          id: submission.id,
          questionId: answer.question.id,
          metadata: submission.metadata,
        });
      }
    }
    await recordLearningActivity(tx, {
      userId: session.sub,
      type: "WRITING_PRACTICE",
      referenceId: getPracticeSetKey(questionIds),
    });
    return saved;
  }, { maxWait: 10_000, timeout: 30_000 });
  const submissionByQuestionId = new Map(savedSubmissions.map((submission) => [
    submission.questionId,
    submission,
  ]));
  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
  revalidatePath("/dashboard");

  return submittedAnswers.map(({ question, ...answer }) => {
    const submission = submissionByQuestionId.get(question.id);
    if (!submission) throw new Error("Could not load the saved writing submission.");
    return {
      questionId: question.id,
      submissionId: submission.id,
      selfRating: readPracticeSelfRating(submission.metadata),
      prompt: question.prompt,
      responseText: answer.responseText,
      correctAnswer: answer.correctAnswer,
      explanation: answer.explanation,
      answerGuidance: answer.answerGuidance,
      isExact: answer.isExact,
    };
  });
}

export async function savePracticeSelfRatingAction(
  skill: "SPEAKING" | "WRITING",
  submissionId: string,
  score: number,
) {
  const session = await requireSession();
  if (
    (skill !== "SPEAKING" && skill !== "WRITING") ||
    typeof submissionId !== "string" ||
    !submissionId ||
    !Number.isInteger(score) ||
    score < 0 ||
    score > 4
  ) {
    throw new Error("Choose a self-rating from 0 to 4.");
  }

  await prisma.$transaction(async (tx) => {
    if (skill === "WRITING") {
      const submission = await tx.writingSubmission.findFirst({
        where: {
          id: submissionId,
          userId: session.sub,
          practiceSessionId: { not: null },
          responseText: { not: "" },
          status: { not: "DRAFT" },
        },
        select: {
          id: true,
          metadata: true,
          question: { select: { skill: true, scope: true, questionType: true } },
        },
      });
      if (
        !submission ||
        submission.question?.skill !== "WRITING" ||
        submission.question.scope !== "PRACTICE_ONLY" ||
        submission.question.questionType === "BUILD_A_SENTENCE"
      ) {
        throw new Error("This writing response cannot be self-rated.");
      }
      await tx.writingSubmission.update({
        where: { id: submission.id },
        data: { metadata: mergePracticeSelfRating(submission.metadata, score) },
      });
      return;
    }

    const submission = await tx.speakingSubmission.findFirst({
      where: {
        id: submissionId,
        userId: session.sub,
        practiceSessionId: { not: null },
        recordingUrl: { not: null },
        status: { not: "DRAFT" },
      },
      select: {
        id: true,
        metadata: true,
        question: { select: { skill: true, scope: true } },
      },
    });
    if (
      !submission ||
      submission.question?.skill !== "SPEAKING" ||
      submission.question.scope !== "PRACTICE_ONLY"
    ) {
      throw new Error("This speaking response cannot be self-rated.");
    }
    await tx.speakingSubmission.update({
      where: { id: submission.id },
      data: { metadata: mergePracticeSelfRating(submission.metadata, score) },
    });
  });
  revalidatePath("/practice/feedback");
}

export async function saveSpeakingPracticeDraftAction(
  practiceSessionId: string,
  questionId: string,
  recordingUrl: string,
  publicId: string,
) {
  const session = await requireSession();
  if (!isPracticeSessionId(practiceSessionId)) throw new Error("This speaking practice session is invalid.");
  if (typeof questionId !== "string" || !questionId) throw new Error("A speaking question is required.");
  validateOwnedSpeakingRecording(session.sub, recordingUrl, publicId);

  const question = await prisma.question.findFirst({
    where: { id: questionId, skill: "SPEAKING", scope: "PRACTICE_ONLY" },
    select: { id: true, prompt: true },
  });
  if (!question) throw new Error("This question does not belong to speaking practice.");

  await prisma.$transaction(async (tx) => {
    const existing = await tx.speakingSubmission.findUnique({
      where: {
        userId_practiceSessionId_questionId: {
          userId: session.sub,
          practiceSessionId,
          questionId,
        },
      },
      select: { id: true, status: true },
    });
    if (existing && existing.status !== "DRAFT") {
      throw new Error("This speaking response has already been submitted for review.");
    }
    if (existing) {
      const updated = await tx.speakingSubmission.updateMany({
        where: { id: existing.id, userId: session.sub, status: "DRAFT" },
        data: { prompt: question.prompt, recordingUrl, publicId },
      });
      if (updated.count !== 1) throw new Error("This speaking response is no longer a draft.");
    } else {
      await tx.speakingSubmission.create({
        data: {
          userId: session.sub,
          practiceSessionId,
          questionId,
          prompt: question.prompt,
          recordingUrl,
          publicId,
          status: "DRAFT",
        },
      });
    }
  });
}

export async function submitSpeakingPracticeSetAction(
  practiceSessionId: string,
  questionIds: string[],
) {
  const session = await requireSession();
  if (!isPracticeSessionId(practiceSessionId)) throw new Error("This speaking practice session is invalid.");
  if (
    !Array.isArray(questionIds) ||
    questionIds.length < 1 ||
    questionIds.length > PRACTICE_QUESTIONS_PER_SET ||
    questionIds.some((id) => typeof id !== "string" || !id) ||
    new Set(questionIds).size !== questionIds.length
  ) {
    throw new Error(`A speaking practice set must contain 1 to ${PRACTICE_QUESTIONS_PER_SET} unique questions.`);
  }

  const questions = await prisma.question.findMany({
    where: { id: { in: questionIds }, skill: "SPEAKING", scope: "PRACTICE_ONLY" },
    select: {
      id: true,
      prompt: true,
      questionType: true,
      instructions: true,
      metadata: true,
      listeningScript: { select: { mediaAsset: { select: { secureUrl: true } } } },
    },
  });
  if (questions.length !== questionIds.length) {
    throw new Error("One or more questions do not belong to speaking practice.");
  }

  const savedRecordings = await prisma.speakingSubmission.count({
    where: {
      userId: session.sub,
      practiceSessionId,
      questionId: { in: questionIds },
      status: "DRAFT",
      recordingUrl: { not: null },
    },
  });
  if (savedRecordings !== questionIds.length) {
    throw new Error(`Save all ${questionIds.length} recordings before submitting for feedback.`);
  }

  const questionById = new Map(questions.map((question) => [question.id, question]));
  const results = questionIds.map((questionId) => {
    const question = questionById.get(questionId);
    if (!question) throw new Error("Question not found in this speaking set.");
    const metadata = question.metadata;
    const sampleResponse = question.questionType === "LISTEN_AND_REPEAT"
      ? getMetadataString(metadata, "answerGuidance")?.replace(/^Expected sentence:\s*/i, "") ??
        getMetadataString(metadata, "sampleResponse")
      : getMetadataString(metadata, "sampleResponse");
    if (!sampleResponse) throw new Error("This speaking question is missing its model answer.");

    return {
      questionId: question.id,
      prompt: question.prompt,
      sampleResponse,
      answerGuidance: getMetadataString(metadata, "answerGuidance"),
      sampleAudioUrl: question.questionType === "LISTEN_AND_REPEAT"
        ? question.listeningScript?.mediaAsset?.secureUrl ?? null
        : null,
    };
  });
  await prisma.$transaction(async (tx) => {
    const drafts = await tx.speakingSubmission.findMany({
      where: {
        userId: session.sub,
        practiceSessionId,
        questionId: { in: questionIds },
      },
      select: { id: true, status: true, recordingUrl: true },
    });
    if (
      drafts.length !== questionIds.length ||
      drafts.some((draft) => draft.status !== "DRAFT" || !draft.recordingUrl)
    ) {
      throw new Error("This speaking set has already been submitted or changed. Refresh and try again.");
    }

    const submitted = await tx.speakingSubmission.updateMany({
      where: {
        userId: session.sub,
        practiceSessionId,
        questionId: { in: questionIds },
        status: "DRAFT",
        recordingUrl: { not: null },
      },
      data: { status: "PENDING" },
    });
    if (submitted.count !== questionIds.length) {
      throw new Error("The speaking set changed while submitting. Refresh and try again.");
    }
    await recordLearningActivity(tx, {
      userId: session.sub,
      type: "SPEAKING_PRACTICE",
      referenceId: getPracticeSetKey(questionIds),
    });
  }, { isolationLevel: "Serializable" });
  const savedSubmissions = await prisma.speakingSubmission.findMany({
    where: { userId: session.sub, practiceSessionId, questionId: { in: questionIds } },
    select: { id: true, questionId: true, metadata: true },
  });
  const submissionByQuestionId = new Map(
    savedSubmissions.flatMap((submission) =>
      submission.questionId ? [[submission.questionId, submission] as const] : [],
    ),
  );
  revalidatePath("/admin/submissions");
  revalidatePath("/practice/feedback");
  revalidatePath("/dashboard");
  return results.map((result) => {
    const submission = submissionByQuestionId.get(result.questionId);
    if (!submission) throw new Error("Could not load the saved speaking submission.");
    return {
      ...result,
      submissionId: submission.id,
      selfRating: readPracticeSelfRating(submission.metadata),
    };
  });
}

export async function resubmitWritingSubmissionAction(submissionId: string, responseText: string) {
  const session = await requireSession();
  const cleanResponse = typeof responseText === "string" ? responseText.trim() : "";
  if (!submissionId || !cleanResponse || cleanResponse.length > 20_000) {
    throw new Error("A writing response of 1 to 20,000 characters is required.");
  }

  await prisma.$transaction(async (tx) => {
    const submission = await tx.writingSubmission.findFirst({
      where: { id: submissionId, userId: session.sub, status: "RETURNED" },
      select: {
        id: true,
        prompt: true,
        responseText: true,
        revisionNote: true,
        metadata: true,
      },
    });
    if (!submission) throw new Error("This writing response is not awaiting revision.");
    const revisionNo = await tx.writingSubmissionRevision.count({ where: { submissionId } }) + 1;
    await tx.writingSubmissionRevision.create({
      data: {
        submissionId,
        revisionNo,
        prompt: submission.prompt,
        responseText: submission.responseText,
        revisionNote: submission.revisionNote,
        metadata: { snapshot: JSON.stringify(submission.metadata) },
      },
    });
    const updated = await tx.writingSubmission.updateMany({
      where: { id: submissionId, userId: session.sub, status: "RETURNED" },
      data: {
        responseText: cleanResponse,
        status: "PENDING",
        revisionNote: null,
        metadata: {},
      },
    });
    if (updated.count !== 1) throw new Error("This writing response changed while you were revising it.");
    await tx.notification.create({
      data: {
        userId: session.sub,
        type: "EVALUATION",
        title: "Writing revision submitted",
        message: "Your updated response is waiting for instructor review.",
        link: "/practice/feedback",
      },
    });
  }, { isolationLevel: "Serializable" });

  revalidatePath("/practice/feedback");
  revalidatePath("/admin/submissions");
}

export async function resubmitSpeakingSubmissionAction(
  submissionId: string,
  recordingUrl: string,
  publicId: string,
) {
  const session = await requireSession();
  if (!submissionId) throw new Error("Submission ID is required.");
  validateOwnedSpeakingRecording(session.sub, recordingUrl, publicId);

  await prisma.$transaction(async (tx) => {
    const submission = await tx.speakingSubmission.findFirst({
      where: { id: submissionId, userId: session.sub, status: "RETURNED" },
      select: {
        id: true,
        prompt: true,
        recordingUrl: true,
        responseText: true,
        publicId: true,
        revisionNote: true,
        metadata: true,
      },
    });
    if (!submission) throw new Error("This speaking response is not awaiting revision.");
    const revisionNo = await tx.speakingSubmissionRevision.count({ where: { submissionId } }) + 1;
    await tx.speakingSubmissionRevision.create({
      data: {
        submissionId,
        revisionNo,
        prompt: submission.prompt,
        recordingUrl: submission.recordingUrl,
        responseText: submission.responseText,
        publicId: submission.publicId,
        revisionNote: submission.revisionNote,
        metadata: { snapshot: JSON.stringify(submission.metadata) },
      },
    });
    const updated = await tx.speakingSubmission.updateMany({
      where: { id: submissionId, userId: session.sub, status: "RETURNED" },
      data: {
        recordingUrl,
        responseText: null,
        publicId,
        status: "PENDING",
        revisionNote: null,
        metadata: {},
      },
    });
    if (updated.count !== 1) throw new Error("This speaking response changed while you were revising it.");
    await tx.notification.create({
      data: {
        userId: session.sub,
        type: "EVALUATION",
        title: "Speaking revision submitted",
        message: "Your updated recording is waiting for instructor review.",
        link: "/practice/feedback",
      },
    });
  }, { isolationLevel: "Serializable" });

  revalidatePath("/practice/feedback");
  revalidatePath("/admin/submissions");
}

export async function markMistakeUnderstoodAction(formData: FormData) {
  const session = await requireSession();
  await prisma.mistakeRecord.updateMany({
    where: { id: String(formData.get("mistakeId")), userId: session.sub },
    data: { understood: true, lastReviewedAt: new Date(), reviewCount: { increment: 1 } },
  });
  revalidatePath("/practice/mistakes");
}
