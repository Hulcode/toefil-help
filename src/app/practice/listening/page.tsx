import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import PracticeSession from "@/components/student/practice-session";
import { getPracticeLevel } from "@/services/practice/practice-level";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";
import { getPracticeSetKey } from "@/services/practice/practice-set-key";
import { getPassedSequenceIds } from "@/services/practice/sequencing";

export const dynamic = "force-dynamic";

export default async function ListeningPracticePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const scripts = await prisma.listeningScript.findMany({
    where: { questions: { some: { skill: "LISTENING", scope: "PRACTICE_ONLY" } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      mediaAsset: true,
      questions: {
        where: { skill: "LISTENING", scope: "PRACTICE_ONLY" },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          prompt: true,
          instructions: true,
          difficulty: true,
          questionType: true,
          options: {
            orderBy: { position: "asc" },
            select: { id: true, text: true },
          },
        },
      },
    },
  });

  const scriptsById = new Map(scripts.map((script) => [script.id, script]));
  const questions = scripts.flatMap((script) => script.questions.map((question) => ({
    id: question.id,
    materialId: script.id,
    prompt: question.prompt,
    instructions: question.instructions,
    options: question.options,
    blankNumber: null,
    answerPrefix: null,
    answerLength: null,
    level: getPracticeLevel("LISTENING", question.questionType, question.prompt, question.difficulty),
  })));

  const levelRank = { EASY: 0, MEDIUM: 1, HARD: 2 } as const;
  const sets = splitPracticeQuestions(questions).map((setQuestions, index) => {
    const materialIds = [...new Set(setQuestions.map((question) => question.materialId))];
    const materials = materialIds.flatMap((materialId) => {
      const script = scriptsById.get(materialId);
      return script ? [{
        id: script.id,
        title: script.title,
        content: null,
        mediaUrl: script.mediaAsset?.secureUrl ?? null,
        transcript: script.transcript,
      }] : [];
    });
    const level = setQuestions.reduce<"EASY" | "MEDIUM" | "HARD">(
      (current, question) => levelRank[question.level] > levelRank[current] ? question.level : current,
      "EASY",
    );

    return {
      id: `listening-set-${index + 1}`,
      title: `Listening practice set ${index + 1}`,
      level,
      content: null,
      materials,
      mediaUrl: null,
      transcript: null,
      questions: setQuestions,
    };
  });
  const setKeys = sets.map((set) => getPracticeSetKey(set.questions.map((question) => question.id)));
  const [savedAttempts, submittedAttempts] = setKeys.length
    ? await Promise.all([
      prisma.objectivePracticeAttempt.findMany({
        where: { userId: session.sub, skill: "LISTENING", status: "DRAFT", setKey: { in: setKeys } },
        include: {
          answers: {
            select: { questionId: true, selectedOptionId: true, responseText: true },
          },
        },
      }),
      prisma.objectivePracticeAttempt.findMany({
        where: { userId: session.sub, skill: "LISTENING", status: "SUBMITTED", setKey: { in: setKeys } },
        select: { setKey: true, score: true, maxScore: true },
      }),
    ])
    : [[], []];
  const initialDrafts = Object.fromEntries(savedAttempts.map((attempt) => [
    attempt.setKey,
    {
      attemptId: attempt.id,
      answers: attempt.answers,
    },
  ]));
  const initialPassedSetKeys = [...getPassedSequenceIds(submittedAttempts.map((attempt) => ({
    sequenceId: attempt.setKey,
    score: attempt.score,
    maxScore: attempt.maxScore,
  })))];

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Recording-based practice"
        title="Listening practice"
        description="Choose a practice set spanning several recordings. Answer all questions, then submit once to see your answers and explanations."
      />
      <PracticeSession
        allQuestionsAtOnce
        initialDrafts={initialDrafts}
        initialPassedSetKeys={initialPassedSetKeys}
        skill="LISTENING"
        sets={sets}
      />
    </main>
  );
}
