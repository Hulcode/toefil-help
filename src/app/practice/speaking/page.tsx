import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import SpeakingPracticeSession from "@/components/student/speaking-practice-session";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";

export const dynamic = "force-dynamic";

function getMetadataValue(metadata: unknown, key: string): unknown {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || !(key in metadata)) return null;
  return Reflect.get(metadata, key);
}

export default async function SpeakingPracticePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const databaseQuestions = await prisma.question.findMany({
    where: { skill: "SPEAKING", scope: "PRACTICE_ONLY" },
    select: {
      id: true,
      prompt: true,
      instructions: true,
      questionType: true,
      metadata: true,
      listeningScript: { select: { transcript: true, mediaAsset: { select: { secureUrl: true } } } },
    },
    orderBy: [{ questionType: "asc" }, { createdAt: "asc" }, { id: "asc" }],
  });
  const questionSets = splitPracticeQuestions(databaseQuestions);
  const questionSetById = new Map(
    questionSets.flatMap((set, index) => set.map((question) => [question.id, index] as const)),
  );
  const savedDrafts = databaseQuestions.length
    ? await prisma.speakingSubmission.findMany({
        where: {
          userId: session.sub,
          status: "DRAFT",
          questionId: { in: databaseQuestions.map((question) => question.id) },
          practiceSessionId: { not: null },
        },
        orderBy: { updatedAt: "desc" },
        select: { questionId: true, practiceSessionId: true, recordingUrl: true, publicId: true },
      })
    : [];
  const initialSessionIds = questionSets.map((set) => {
    const setQuestionIds = new Set(set.map((question) => question.id));
    return savedDrafts.find((draft) =>
      draft.questionId && setQuestionIds.has(draft.questionId) && draft.practiceSessionId,
    )?.practiceSessionId ?? randomUUID();
  });
  const initialRecordings = Object.fromEntries(savedDrafts.flatMap((draft) =>
    draft.questionId &&
    draft.recordingUrl &&
    draft.practiceSessionId &&
    initialSessionIds[questionSetById.get(draft.questionId) ?? -1] === draft.practiceSessionId
      ? [[draft.questionId, { url: draft.recordingUrl, publicId: draft.publicId, saved: true }]]
      : [],
  ));

  const questions = databaseQuestions.map((question) => {
    const responseTime = getMetadataValue(question.metadata, "responseTimeSec");
    const visualAssetUrl = getMetadataValue(question.metadata, "visualAssetUrl");
    const visualAlt = getMetadataValue(question.metadata, "visualAlt");
    return {
      id: question.id,
      prompt: question.prompt,
      instructions: question.instructions ?? "",
      questionType: question.questionType,
      responseTimeSec: typeof responseTime === "number" ? responseTime : 45,
      promptAudioUrl: question.listeningScript?.mediaAsset?.secureUrl ?? null,
      promptAudioText: question.listeningScript?.transcript ?? null,
      visualAssetUrl: typeof visualAssetUrl === "string" ? visualAssetUrl : null,
      visualAlt: typeof visualAlt === "string" ? visualAlt : null,
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Skill-building practice"
        title="Speaking practice"
        description="Choose a set of up to 25 questions. Recordings save automatically; submit each set for instructor feedback and compare with model answers."
      />
      <SpeakingPracticeSession
        initialRecordings={initialRecordings}
        initialSessionIds={initialSessionIds}
        key={initialSessionIds.join(":")}
        questions={questions}
      />
    </main>
  );
}
