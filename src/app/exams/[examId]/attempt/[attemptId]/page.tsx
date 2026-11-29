import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { getStudentQuestionMetadata } from "@/services/exams/student-question-metadata";
import ExamRunner from "./exam-runner";

export const dynamic = "force-dynamic";

type SnapshotSection = {
  id: string;
  title: string;
  skill: string;
  instructions: string | null;
  durationSec: number;
  questions: Array<{
    id: string;
    prompt: string;
    skill: string;
    questionType: string;
    instructions: string | null;
    passage: { title: string; content: string } | null;
    audioUrl: string | null;
    audioText?: string | null;
    audioKey?: string | null;
    options: Array<{ id: string; text: string }>;
    metadata?: {
      tiles?: string[];
      responseTimeSec?: number;
      visualAssetUrl?: string;
      visualAlt?: string;
      emailTo?: string;
      emailSubject?: string;
      blankNumber?: number;
      answerPrefix?: string;
      answerLength?: number;
    };
  }>;
};

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ examId: string; attemptId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { examId, attemptId } = await params;
  const attempt = await prisma.examAttempt.findFirst({
    where: { id: attemptId, examId, userId: session.sub },
    include: { answers: { select: { questionId: true, optionId: true, answerText: true } } },
  });
  if (!attempt) redirect("/exams");
  if (attempt.status !== "IN_PROGRESS") redirect(`/exams/results/${attemptId}`);

  const snapshot = attempt.examSnapshot as unknown as {
    title: string;
    sections: SnapshotSection[];
    activeSectionIndex?: number;
    activeSectionStartedAt?: string;
    activeQuestionIndex?: number;
    reviewQuestionIds?: string[];
    pausedRemainingMs?: number;
    playedAudioKeys?: string[];
  };
  const initialSectionIndex = snapshot.activeSectionIndex ?? 0;
  const initialQuestionIndex = snapshot.activeQuestionIndex ?? 0;
  const initialSectionStartedAt = snapshot.activeSectionStartedAt ?? attempt.startedAt.toISOString();
  const activeSectionSnapshot = Array.isArray(snapshot.sections)
    ? snapshot.sections[initialSectionIndex]
    : undefined;
  const pausedStateValid = snapshot.pausedRemainingMs === undefined ||
    (typeof snapshot.pausedRemainingMs === "number" &&
      Number.isFinite(snapshot.pausedRemainingMs) &&
      snapshot.pausedRemainingMs >= 0 &&
      snapshot.pausedRemainingMs <= (activeSectionSnapshot?.durationSec ?? 0) * 1000);
  const playedAudioKeys = snapshot.playedAudioKeys ?? [];
  const initialReviewQuestionIds = snapshot.reviewQuestionIds ?? [];
  const playedAudioKeysValid = Array.isArray(playedAudioKeys) &&
    playedAudioKeys.every((key) => typeof key === "string");
  const reviewQuestionIdsValid = Array.isArray(initialReviewQuestionIds) &&
    initialReviewQuestionIds.every((id) =>
      typeof id === "string" && activeSectionSnapshot?.questions.some((question) => question.id === id),
    );
  if (
    !Array.isArray(snapshot.sections) ||
    snapshot.sections.length !== 4 ||
    !activeSectionSnapshot ||
    !Number.isInteger(initialSectionIndex) ||
    initialSectionIndex < 0 ||
    initialSectionIndex >= 4 ||
    !Number.isInteger(initialQuestionIndex) ||
    initialQuestionIndex < 0 ||
    initialQuestionIndex >= (activeSectionSnapshot?.questions.length ?? 0) ||
    !Number.isFinite(Date.parse(initialSectionStartedAt)) ||
    !pausedStateValid ||
    !playedAudioKeysValid ||
    !reviewQuestionIdsValid
  ) redirect("/exams");
  const completeWordQuestionIds = activeSectionSnapshot.questions
    .filter((question) => question.questionType === "COMPLETE_THE_WORDS")
    .map((question) => question.id);
  const blankQuestionDetails = completeWordQuestionIds.length
    ? await prisma.question.findMany({
        where: { id: { in: completeWordQuestionIds } },
        select: {
          id: true,
          prompt: true,
          questionType: true,
          metadata: true,
          readingPassage: { select: { content: true } },
        },
      })
    : [];
  const blankMetadataById = new Map(blankQuestionDetails.map((question) => [
    question.id,
    getStudentQuestionMetadata({
      questionType: question.questionType,
      prompt: question.prompt,
      metadata: question.metadata,
      passageContent: question.readingPassage?.content ?? null,
    }),
  ]));
  const activeSection = {
    ...activeSectionSnapshot,
    questions: activeSectionSnapshot.questions.map((question) => ({
      ...question,
      metadata: {
        ...question.metadata,
        ...(blankMetadataById.get(question.id) ?? {}),
      },
    })),
  };
  const activeQuestionIds = new Set(activeSection.questions.map((question) => question.id));

  return (
    <ExamRunner
      attemptId={attemptId}
      initialAnswers={Object.fromEntries(attempt.answers.filter((answer) => activeQuestionIds.has(answer.questionId)).map((answer) => [
        answer.questionId,
        { optionId: answer.optionId, answerText: answer.answerText },
      ]))}
      initialSectionNumber={initialSectionIndex + 1}
      initialQuestionIndex={initialQuestionIndex}
      initialSectionStartedAt={initialSectionStartedAt}
      initialPausedRemainingMs={snapshot.pausedRemainingMs ?? null}
      initialPlayedAudioKeys={playedAudioKeys}
      initialReviewQuestionIds={initialReviewQuestionIds}
      key={`${initialSectionIndex}-${initialSectionStartedAt}-${snapshot.pausedRemainingMs ?? "running"}`}
      sections={[activeSection]}
      title={snapshot.title}
    />
  );
}
