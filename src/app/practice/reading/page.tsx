import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import PracticeSession from "@/components/student/practice-session";
import { getPracticeAnswerKey, getPracticeLevel } from "@/services/practice/practice-level";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";
import { getPracticeSetKey } from "@/services/practice/practice-set-key";
import { getPassedSequenceIds } from "@/services/practice/sequencing";

export const dynamic = "force-dynamic";

export default async function ReadingPracticePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const questions = await prisma.question.findMany({
    where: { skill: "READING", scope: "PRACTICE_ONLY" },
    include: {
      options: { orderBy: { position: "asc" }, select: { id: true, text: true } },
      readingPassage: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const sets = new Map<string, {
    id: string;
    title: string;
    level: "EASY" | "MEDIUM" | "HARD";
    content: string | null;
    mediaUrl: null;
    transcript: null;
    questions: Array<{
      id: string;
      materialId: string;
      level: "EASY" | "MEDIUM" | "HARD";
      prompt: string;
      instructions: string | null;
      options: Array<{ id: string; text: string }>;
      blankNumber: number | null;
      answerPrefix: string | null;
      answerLength: number | null;
    }>;
  }>();
  const levelRank = { EASY: 0, MEDIUM: 1, HARD: 2 } as const;

  for (const question of questions) {
    const level = getPracticeLevel("READING", question.questionType, question.prompt, question.difficulty);
    const passageId = question.readingPassageId ?? "independent";
    const id = passageId;
    const passage = question.readingPassage;
    const blankNumberMatch = question.prompt.match(/blank\s+(\d+)/i);
    const blankNumber = blankNumberMatch ? Number(blankNumberMatch[1]) : null;
    const blankMarker = blankNumber === null
      ? null
      : passage?.content.match(new RegExp(`\\[${blankNumber}\\]\\s*([A-Za-z]+)(_{2,})`));
    const answerPrefix = blankMarker?.[1] ?? null;
    const answerKey = getPracticeAnswerKey(question.metadata);
    const answerLength = answerKey
      ? Math.max(0, [...answerKey].length - [...(answerPrefix ?? "")].length)
      : null;

    let set = sets.get(id);
    if (!set) {
      set = {
        id,
        title: passage?.title ?? "Reading questions",
        level,
        content: passage?.content ?? null,
        mediaUrl: null,
        transcript: null,
        questions: [],
      };
      sets.set(id, set);
    } else if (levelRank[level] > levelRank[set.level]) {
      set.level = level;
    }
    set.questions.push({
      id: question.id,
      materialId: passageId,
      level,
      prompt: question.prompt,
      instructions: question.instructions,
      options: question.options,
      blankNumber,
      answerPrefix,
      answerLength,
    });
  }

  const passageGroups = [...sets.values()];
  const allQuestions = passageGroups.flatMap((passage) => passage.questions);
  const readingSets = splitPracticeQuestions(allQuestions).map((questions, index) => {
    const passages = new Map<string, {
      id: string;
      title: string;
      content: string | null;
    }>();
    let level: "EASY" | "MEDIUM" | "HARD" = "EASY";
    const levelRank = { EASY: 0, MEDIUM: 1, HARD: 2 } as const;

    for (const question of questions) {
      const passage = passageGroups.find((item) => item.id === question.materialId);
      if (!passage) continue;
      passages.set(passage.id, {
        id: passage.id,
        title: passage.title,
        content: passage.content,
      });
      if (levelRank[question.level] > levelRank[level]) level = question.level;
    }

    return {
      id: `reading-set-${index + 1}`,
      title: `Reading practice set ${index + 1}`,
      level,
      content: null,
      materials: [...passages.values()].map((passage) => ({
        ...passage,
        mediaUrl: null,
        transcript: null,
      })),
      mediaUrl: null,
      transcript: null,
      questions,
    };
  });
  const setKeys = readingSets.map((set) => getPracticeSetKey(set.questions.map((question) => question.id)));
  const [savedAttempts, submittedAttempts] = setKeys.length
    ? await Promise.all([
      prisma.objectivePracticeAttempt.findMany({
        where: { userId: session.sub, skill: "READING", status: "DRAFT", setKey: { in: setKeys } },
        include: {
          answers: {
            select: { questionId: true, selectedOptionId: true, responseText: true },
          },
        },
      }),
      prisma.objectivePracticeAttempt.findMany({
        where: { userId: session.sub, skill: "READING", status: "SUBMITTED", setKey: { in: setKeys } },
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
        eyebrow="Passage-based practice"
        title="Reading practice"
        description="Choose a practice set spanning several passages. Complete all answers together, then submit once to see your answers and explanations."
      />
      <PracticeSession
        allQuestionsAtOnce
        initialDrafts={initialDrafts}
        initialPassedSetKeys={initialPassedSetKeys}
        skill="READING"
        sets={readingSets}
      />
    </main>
  );
}
