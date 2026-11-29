import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock3, FileText, Mic, PenLine } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import {
  PRACTICE_RUBRICS,
  readCriterionScores,
} from "@/services/scoring/practice-rubric";
import {
  readPracticeAutoMark,
  readPracticeSelfRating,
} from "@/services/scoring/practice-self-rating";
import PracticeSelfRating from "@/components/student/practice-self-rating";
import BrowserSpeechButton from "@/components/student/browser-speech-button";
import SubmissionRevisionForm from "@/components/student/submission-revision-form";

export const dynamic = "force-dynamic";

const statusPresentation: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  PENDING: { label: "Waiting for review", className: "bg-amber-50 text-amber-800" },
  IN_REVIEW: { label: "In review", className: "bg-blue-50 text-blue-800" },
  REVIEWED: { label: "Feedback ready", className: "bg-emerald-50 text-emerald-800" },
  RETURNED: { label: "Revision requested", className: "bg-orange-50 text-orange-800" },
};

function formatSubmissionDate(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getMetadataString(metadata: unknown, key: string): string | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata) || !(key in metadata)) return null;
  const value = Reflect.get(metadata, key);
  return typeof value === "string" ? value : null;
}

export default async function PracticeFeedbackPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [speaking, writing] = await Promise.all([
    prisma.speakingSubmission.findMany({
      where: { userId: session.sub, status: { not: "DRAFT" } },
      include: {
        question: {
          select: {
            questionType: true,
            metadata: true,
            listeningScript: { select: { mediaAsset: { select: { secureUrl: true } } } },
          },
        },
        examAttempt: { include: { exam: { select: { title: true } } } },
        evaluations: { orderBy: { createdAt: "desc" }, take: 1 },
        revisions: {
          orderBy: { revisionNo: "desc" },
          select: {
            id: true,
            revisionNo: true,
            prompt: true,
            responseText: true,
            recordingUrl: true,
            revisionNote: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.writingSubmission.findMany({
      where: { userId: session.sub, status: { not: "DRAFT" } },
      include: {
        question: { select: { questionType: true, instructions: true, metadata: true } },
        examAttempt: { include: { exam: { select: { title: true } } } },
        evaluations: { orderBy: { createdAt: "desc" }, take: 1 },
        revisions: {
          orderBy: { revisionNo: "desc" },
          select: {
            id: true,
            revisionNo: true,
            prompt: true,
            responseText: true,
            revisionNote: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const submissions = [
    ...speaking.map((submission) => ({
      id: submission.id,
      skill: "Speaking",
      rubricSkill: "speaking" as const,
      prompt: submission.prompt,
      responseText: submission.responseText,
      recordingUrl: submission.recordingUrl,
      revisionNote: submission.revisionNote,
      revisions: submission.revisions,
      status: submission.status,
      questionType: submission.question?.questionType,
      instructions: null,
      emailTo: null,
      emailSubject: null,
      modelAnswer: submission.question?.questionType === "LISTEN_AND_REPEAT"
        ? getMetadataString(submission.question.metadata, "answerGuidance")?.replace(/^Expected sentence:\s*/i, "") ??
          getMetadataString(submission.question.metadata, "sampleResponse")
        : getMetadataString(submission.question?.metadata, "sampleResponse"),
      modelAudioUrl: submission.question?.questionType === "LISTEN_AND_REPEAT"
        ? submission.question.listeningScript?.mediaAsset?.secureUrl ?? null
        : null,
      answerGuidance: getMetadataString(submission.question?.metadata, "answerGuidance"),
      isPractice: Boolean(submission.practiceSessionId),
      selfRating: readPracticeSelfRating(submission.metadata),
      autoMark: readPracticeAutoMark(submission.metadata),
      source: submission.practiceSessionId ? "Skill practice" : submission.examAttempt?.exam.title ?? "Mock exam",
      createdAt: submission.createdAt,
      evaluation: submission.evaluations[0] ?? null,
    })),
    ...writing.map((submission) => ({
      id: submission.id,
      skill: "Writing",
      rubricSkill: "writing" as const,
      prompt: submission.prompt,
      responseText: submission.responseText,
      recordingUrl: null,
      revisionNote: submission.revisionNote,
      revisions: submission.revisions.map((revision) => ({ ...revision, recordingUrl: null })),
      status: submission.status,
      questionType: submission.question?.questionType,
      instructions: submission.question?.instructions,
      emailTo: getMetadataString(submission.question?.metadata, "emailTo"),
      emailSubject: getMetadataString(submission.question?.metadata, "emailSubject"),
      modelAnswer: getMetadataString(submission.question?.metadata, "sampleResponse"),
      modelAudioUrl: null,
      answerGuidance: getMetadataString(submission.question?.metadata, "answerGuidance"),
      isPractice: Boolean(submission.practiceSessionId),
      selfRating: readPracticeSelfRating(submission.metadata),
      autoMark: readPracticeAutoMark(submission.metadata),
      source: submission.practiceSessionId ? "Skill practice" : submission.examAttempt?.exam.title ?? "Mock exam",
      createdAt: submission.createdAt,
      evaluation: submission.evaluations[0] ?? null,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const awaitingReview = submissions.filter((submission) =>
    submission.status === "PENDING" || submission.status === "IN_REVIEW",
  );
  const reviewed = submissions.filter((submission) => submission.status === "REVIEWED");
  const returned = submissions.filter((submission) => submission.status === "RETURNED");
  const submissionGroups = [
    {
      title: "Awaiting instructor review",
      description: "Your work is queued for review or currently being reviewed.",
      submissions: awaitingReview,
    },
    {
      title: "Feedback received",
      description: "Scores, comments, and next steps from your instructor.",
      submissions: reviewed,
    },
    {
      title: "Revision requested",
      description: "Responses your instructor has returned for another attempt.",
      submissions: returned,
    },
  ].filter((group) => group.submissions.length > 0);

  function renderSubmission(submission: (typeof submissions)[number]) {
    const corrections = submission.evaluation?.corrections;
    const correctionItems = Array.isArray(corrections)
      ? corrections.filter((item): item is string => typeof item === "string")
      : [];
    const criterionScores = submission.evaluation
      ? readCriterionScores(submission.evaluation.criterionScores, submission.rubricSkill)
      : null;
    const status = statusPresentation[submission.status] ?? statusPresentation.PENDING;
    const dateTime = submission.createdAt.toISOString();
    const SkillIcon = submission.skill === "Speaking" ? Mic : PenLine;
    const waitingMessage = submission.status === "IN_REVIEW"
      ? "An instructor has started reviewing this response."
      : submission.status === "RETURNED"
        ? "This response was returned for revision. Check here for instructor notes."
        : "Your response is saved and waiting for an instructor to review it.";

    return (
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" key={`${submission.skill}-${submission.id}`}>
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <SkillIcon aria-hidden="true" size={19} />
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900">
                {submission.skill} · {submission.questionType?.replaceAll("_", " ") ?? "Response"}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span>{submission.source}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={dateTime}>{formatSubmissionDate(submission.createdAt)}</time>
              </div>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}>
            {status.label}
          </span>
        </header>

        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          <section className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <FileText aria-hidden="true" size={14} />
              Prompt
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{submission.prompt}</p>
          </section>

          <section className="min-w-0 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <SkillIcon aria-hidden="true" size={14} />
              Your response
            </div>
            {submission.recordingUrl && (
              <audio
                aria-label="Your speaking response"
                className="mt-3 w-full"
                controls
                preload="metadata"
                src={submission.recordingUrl}
              />
            )}
            {submission.responseText ? (
              <p className="mt-2 max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                {submission.responseText}
              </p>
            ) : !submission.recordingUrl ? (
              <p className="mt-2 text-sm text-slate-500">No written response was saved.</p>
            ) : null}
          </section>
        </div>

        {submission.isPractice && submission.modelAnswer && (
          <section className="mx-4 rounded-xl bg-emerald-50 p-4 text-emerald-950 sm:mx-5">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Model answer</p>
            {submission.skill === "Speaking" && (
              submission.modelAudioUrl ? (
                <audio
                  aria-label="Model speaking answer"
                  className="mt-2 w-full"
                  controls
                  preload="metadata"
                  src={submission.modelAudioUrl}
                />
              ) : (
                <div className="mt-2">
                  <BrowserSpeechButton label="Play model answer" text={submission.modelAnswer} />
                </div>
              )
            )}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{submission.modelAnswer}</p>
            {submission.answerGuidance && (
              <p className="mt-2 text-sm leading-6"><strong>Self-review:</strong> {submission.answerGuidance}</p>
            )}
          </section>
        )}

        {submission.revisions.length > 0 && (
          <details className="mx-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:mx-5">
            <summary className="cursor-pointer text-sm font-bold text-slate-700">
              Previous versions ({submission.revisions.length})
            </summary>
            <ol className="mt-3 space-y-3">
              {submission.revisions.map((revision) => (
                <li className="rounded-lg border border-slate-200 bg-white p-3" key={revision.id}>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Version {revision.revisionNo} · {formatSubmissionDate(revision.createdAt)}
                  </p>
                  {revision.revisionNote && (
                    <p className="mt-2 text-sm text-orange-800"><strong>Instructor note:</strong> {revision.revisionNote}</p>
                  )}
                  {revision.recordingUrl && (
                    <audio aria-label={`Previous speaking response, version ${revision.revisionNo}`} className="mt-2 w-full" controls src={revision.recordingUrl} />
                  )}
                  {revision.responseText && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{revision.responseText}</p>
                  )}
                </li>
              ))}
            </ol>
          </details>
        )}

        {submission.status === "RETURNED" && (
          <section className="mx-4 rounded-xl border border-orange-200 bg-orange-50 p-4 sm:mx-5">
            <p className="text-xs font-bold uppercase tracking-wide text-orange-800">Instructor revision note</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-orange-950">
              {submission.revisionNote ?? "Please revise your response and submit it again."}
            </p>
            <SubmissionRevisionForm
              emailSubject={submission.emailSubject}
              emailTo={submission.emailTo}
              initialResponse={submission.responseText}
              instructions={submission.instructions}
              prompt={submission.prompt}
              questionType={submission.questionType}
              skill={submission.skill as "Speaking" | "Writing"}
              submissionId={submission.id}
            />
          </section>
        )}

        {submission.isPractice && submission.skill === "Writing" && submission.questionType === "BUILD_A_SENTENCE" && submission.autoMark !== null && (
          <p className={`mx-4 rounded-xl px-4 py-3 text-sm font-bold sm:mx-5 ${
            submission.autoMark ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"
          }`}>
            Auto-mark: {submission.autoMark ? "Correct" : "Incorrect"}
          </p>
        )}
        {submission.isPractice && submission.status !== "RETURNED" && !(
          submission.skill === "Writing" && submission.questionType === "BUILD_A_SENTENCE"
        ) && (
          <div className="px-4 pb-4 sm:px-5">
            <PracticeSelfRating
              initialRating={submission.selfRating}
              skill={submission.skill === "Speaking" ? "SPEAKING" : "WRITING"}
              submissionId={submission.id}
            />
          </div>
        )}

        {submission.evaluation ? (
          <section aria-label="Instructor evaluation" className="border-t border-emerald-100 bg-emerald-50/70 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Instructor evaluation</p>
                <h4 className="mt-1 text-lg font-bold text-slate-900">Your feedback</h4>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white px-4 py-2 text-right">
                <p className="text-xs font-semibold text-slate-500">Overall practice score</p>
                <p className="mt-0.5 text-xl font-extrabold text-emerald-800">
                  {submission.evaluation.score}<span className="ml-1 text-sm font-semibold text-slate-500">/ 4 · unofficial</span>
                </p>
              </div>
            </div>

            {criterionScores && (
              <dl className="mt-4 grid gap-3 md:grid-cols-3">
                {PRACTICE_RUBRICS[submission.rubricSkill].map((criterion) => {
                  const score = criterionScores[criterion.id];
                  return (
                    <div className="rounded-xl border border-emerald-100 bg-white p-3" key={criterion.id}>
                      <div className="flex items-start justify-between gap-2">
                        <dt className="text-sm font-semibold leading-5 text-slate-700">{criterion.name}</dt>
                        <dd className="shrink-0 text-sm font-bold text-emerald-800">{score} / 4</dd>
                      </div>
                      <div
                        aria-label={`${criterion.name}: ${score} out of 4`}
                        aria-valuemax={4}
                        aria-valuemin={0}
                        aria-valuenow={score}
                        className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-100"
                        role="progressbar"
                      >
                        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${score * 25}%` }} />
                      </div>
                    </div>
                  );
                })}
              </dl>
            )}

            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              <section className="rounded-xl border border-emerald-100 bg-white p-4">
                <h5 className="text-sm font-bold text-slate-800">Instructor comments</h5>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {submission.evaluation.feedback}
                </p>
              </section>
              {correctionItems.length > 0 && (
                <section className="rounded-xl border border-emerald-100 bg-white p-4">
                  <h5 className="text-sm font-bold text-slate-800">Practice points</h5>
                  <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700">
                    {correctionItems.map((item, index) => (
                      <li className="flex gap-2" key={`${index}-${item}`}>
                        <CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-emerald-700" size={15} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </section>
        ) : (
          <div className="flex items-start gap-3 border-t border-slate-100 px-5 py-4">
            {submission.status === "RETURNED" ? (
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-orange-600" size={18} />
            ) : (
              <Clock3 aria-hidden="true" className="mt-0.5 shrink-0 text-blue-600" size={18} />
            )}
            <p className="text-sm leading-6 text-slate-600">{waitingMessage}</p>
          </div>
        )}
      </article>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 sm:py-10">
      <header className="overflow-hidden rounded-3xl bg-[#08264a] p-6 text-white shadow-sm sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-sm font-semibold text-cyan-200">Your learning progress</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Speaking &amp; writing feedback</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              Follow each submission from review to scored feedback, with clear next steps for your practice.
            </p>
          </div>
          <div aria-label="Submission summary" className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-xl font-extrabold text-white">{awaitingReview.length}</p>
              <p className="mt-1 text-[11px] font-medium leading-4 text-slate-300 sm:text-xs">Awaiting review</p>
            </div>
            <div className="min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-xl font-extrabold text-white">{reviewed.length}</p>
              <p className="mt-1 text-[11px] font-medium leading-4 text-slate-300 sm:text-xs">Feedback ready</p>
            </div>
            <div className="min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
              <p className="text-xl font-extrabold text-white">{returned.length}</p>
              <p className="mt-1 text-[11px] font-medium leading-4 text-slate-300 sm:text-xs">Revisions</p>
            </div>
          </div>
        </div>
      </header>

      {!submissions.length ? (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <FileText aria-hidden="true" size={22} />
          </div>
          <h2 className="mt-4 font-bold text-slate-900">No submitted responses yet</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            Complete a speaking or writing practice set to save your work and request instructor feedback.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800" href="/practice/speaking">
              <Mic aria-hidden="true" size={16} /> Speaking practice
            </Link>
            <Link className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/practice/writing">
              <PenLine aria-hidden="true" size={16} /> Writing practice
            </Link>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          {submissionGroups.map((group) => (
            <section aria-label={group.title} className="space-y-4" key={group.title}>
              <header className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">{group.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{group.description}</p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 shadow-sm ring-1 ring-slate-200">
                  {group.submissions.length} {group.submissions.length === 1 ? "response" : "responses"}
                </span>
              </header>
              <div className="space-y-4">{group.submissions.map(renderSubmission)}</div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
