import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import WritingPracticeSession from "@/components/student/writing-practice-session";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";
import { getStudentQuestionMetadata } from "@/services/exams/student-question-metadata";

export const dynamic = "force-dynamic";

export default async function WritingPracticePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const questions = await prisma.question.findMany({
    where: { skill: "WRITING", scope: "PRACTICE_ONLY" },
    select: {
      id: true,
      prompt: true,
      instructions: true,
      questionType: true,
      metadata: true,
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const questionSets = splitPracticeQuestions(questions);
  const questionSetById = new Map(
    questionSets.flatMap((set, index) => set.map((question) => [question.id, index] as const)),
  );
  const savedDrafts = questions.length
    ? await prisma.writingSubmission.findMany({
        where: {
          userId: session.sub,
          status: "DRAFT",
          questionId: { in: questions.map((question) => question.id) },
          practiceSessionId: { not: null },
        },
        orderBy: { updatedAt: "desc" },
        select: { questionId: true, practiceSessionId: true, responseText: true, metadata: true },
      })
    : [];
  const initialSessionIds = questionSets.map((set) => {
    const setQuestionIds = new Set(set.map((question) => question.id));
    return savedDrafts.find((draft) =>
      draft.questionId && setQuestionIds.has(draft.questionId) && draft.practiceSessionId,
    )?.practiceSessionId ?? randomUUID();
  });
  const initialResponses = Object.fromEntries(savedDrafts.flatMap((draft) => {
    if (!draft.questionId) return [];
    const setIndex = questionSetById.get(draft.questionId);
    if (setIndex === undefined || draft.practiceSessionId !== initialSessionIds[setIndex]) return [];
    const tileIndices = draft.metadata && typeof draft.metadata === "object" &&
      "tileIndices" in draft.metadata && Array.isArray(draft.metadata.tileIndices)
      ? draft.metadata.tileIndices.filter((index): index is number => Number.isInteger(index))
      : [];
    return [[draft.questionId, { responseText: draft.responseText, tileIndices }]];
  }));

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Skill-building practice"
        title="Writing practice"
        description="Choose a set of up to 25 questions. Your responses save automatically; submit each set for instructor feedback and compare it with sample answers."
      />
      <WritingPracticeSession
        key={initialSessionIds.join(":")}
        initialResponses={initialResponses}
        initialSessionIds={initialSessionIds}
        questions={questions.map((question) => {
          const metadata = getStudentQuestionMetadata({
            questionType: question.questionType,
            prompt: question.prompt,
            metadata: question.metadata,
            passageContent: null,
          });
          return {
            id: question.id,
            prompt: question.prompt,
            instructions: question.instructions,
            questionType: question.questionType,
            tiles: metadata.tiles ?? [],
            emailTo: metadata.emailTo,
            emailSubject: metadata.emailSubject,
          };
        })}
      />
    </main>
  );
}
