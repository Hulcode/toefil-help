import {
  evaluateSubmissionAction,
  markSubmissionInReviewAction,
  returnSubmissionForRevisionAction,
} from "@/actions/admin/submission-actions";
import { prisma } from "@/lib/prisma";
import {
  PRACTICE_RUBRICS,
  PRACTICE_SCORE_ANCHORS,
} from "@/services/scoring/practice-rubric";

export const dynamic = "force-dynamic";

export default async function AdminSubmissionsPage() {
  const [speaking, writing] = await Promise.all([
    prisma.speakingSubmission.findMany({
      where: { status: { in: ["PENDING", "IN_REVIEW"] } },
      include: {
        user: { select: { name: true, email: true } },
        question: { select: { questionType: true } },
        examAttempt: { include: { exam: { select: { title: true } } } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.writingSubmission.findMany({
      where: { status: { in: ["PENDING", "IN_REVIEW"] } },
      include: {
        user: { select: { name: true, email: true } },
        question: { select: { questionType: true } },
        examAttempt: { include: { exam: { select: { title: true } } } },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const queue = [
    ...speaking.map((submission) => ({ ...submission, type: "speaking" as const })),
    ...writing.map((submission) => ({ ...submission, type: "writing" as const })),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Student work</p>
        <h1 className="mt-1 text-3xl font-bold">Speaking and writing review</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Score each skill-specific criterion from 0 to 4, then give specific feedback and next steps.
        </p>
      </header>

      {!queue.length ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No submissions are waiting for review.
        </p>
      ) : (
        <section aria-label="Submissions awaiting review" className="space-y-4">
          {queue.map((submission) => {
            const type = submission.type;
            const source = submission.practiceSessionId
              ? "Skill practice"
              : submission.examAttempt?.exam.title ?? "Mock exam";
            return (
              <article className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm" key={`${type}-${submission.id}`}>
                <header className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                      {type} · {submission.question?.questionType?.replaceAll("_", " ") ?? "Response"} · {source}
                    </p>
                    <h2 className="mt-1 font-semibold">{submission.user.name ?? submission.user.email}</h2>
                    <p className="text-xs text-muted-foreground">{submission.createdAt.toLocaleString()}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{submission.status}</span>
                </header>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Prompt</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{submission.prompt}</p>
                </div>
                {type === "speaking" && submission.recordingUrl ? (
                  <audio aria-label={`Speaking response by ${submission.user.name ?? submission.user.email}`} className="w-full" controls src={submission.recordingUrl} />
                ) : null}
                {submission.responseText ? (
                  <div className="rounded-xl border p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Student response</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{submission.responseText}</p>
                  </div>
                ) : type === "speaking" && !submission.recordingUrl ? (
                  <p className="text-sm text-amber-700">No recording or text response was attached.</p>
                ) : null}

                <div className="flex flex-wrap items-end gap-3">
                  {submission.status === "PENDING" && (
                    <form action={markSubmissionInReviewAction}>
                      <input name="type" type="hidden" value={type} />
                      <input name="submissionId" type="hidden" value={submission.id} />
                      <button className="h-10 rounded-md border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-800 hover:bg-blue-100" type="submit">
                        Mark in review
                      </button>
                    </form>
                  )}
                  <form action={returnSubmissionForRevisionAction} className="grid min-w-[min(100%,24rem)] flex-1 gap-2 rounded-xl border border-orange-200 bg-orange-50/50 p-3">
                    <input name="type" type="hidden" value={type} />
                    <input name="submissionId" type="hidden" value={submission.id} />
                    <label className="text-sm font-semibold text-orange-950">
                      Return for revision
                      <textarea
                        className="mt-1 min-h-20 w-full rounded-md border border-orange-200 bg-white p-3 font-normal text-slate-800"
                        maxLength={5000}
                        name="note"
                        placeholder="Explain what the student should revise."
                        required
                      />
                    </label>
                    <button className="h-10 justify-self-start rounded-md bg-orange-700 px-4 text-sm font-semibold text-white hover:bg-orange-800" type="submit">
                      Send revision request
                    </button>
                  </form>
                </div>

                <form action={evaluateSubmissionAction} className="grid gap-3 rounded-xl border p-4">
                  <input name="type" type="hidden" value={type} />
                  <input name="submissionId" type="hidden" value={submission.id} />
                  <div>
                    <h3 className="font-semibold">Analytic practice rubric</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Score each criterion. The overall 0–4 score is their mean, rounded to the nearest whole number. This is practice feedback, not an official TOEFL score.
                    </p>
                    <details className="mt-2 rounded-lg bg-slate-50 p-3 text-sm">
                      <summary className="cursor-pointer font-semibold">Shared 0–4 scoring anchors</summary>
                      <ol className="mt-3 space-y-2">
                        {PRACTICE_SCORE_ANCHORS.map((anchor) => (
                          <li key={anchor.score}>
                            <strong>{anchor.score} · {anchor.label}:</strong> {anchor.description}
                          </li>
                        ))}
                      </ol>
                    </details>
                  </div>
                  <fieldset className="grid gap-3 sm:grid-cols-3">
                    <legend className="sr-only">Score each rubric criterion</legend>
                    {PRACTICE_RUBRICS[type].map((criterion) => (
                      <label className="text-sm font-semibold" key={criterion.id}>
                        {criterion.name}
                        <span className="mt-1 block min-h-12 font-normal text-muted-foreground">{criterion.description}</span>
                        <select
                          aria-label={`Score for ${criterion.name}`}
                          className="mt-1 h-10 w-full rounded-md border bg-white px-3"
                          defaultValue=""
                          name={`criterion_${criterion.id}`}
                          required
                        >
                          <option disabled value="">Choose a score</option>
                          {PRACTICE_SCORE_ANCHORS.map((anchor) => (
                            <option key={anchor.score} value={anchor.score}>{anchor.score} · {anchor.label}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </fieldset>
                  <label className="text-sm font-semibold">
                    Feedback
                    <textarea className="mt-1 min-h-24 w-full rounded-md border p-3 font-normal" maxLength={5000} name="feedback" placeholder="Explain what worked and what to improve next." required />
                  </label>
                  <label className="text-sm font-semibold">
                    Corrections or practice points <span className="font-normal text-muted-foreground">(one per line)</span>
                    <textarea className="mt-1 min-h-20 w-full rounded-md border p-3 font-normal" maxLength={10000} name="corrections" placeholder="Add a specific correction or next step" />
                  </label>
                  <button className="h-10 justify-self-start rounded-md bg-primary px-4 font-semibold text-primary-foreground" type="submit">
                    Save feedback
                  </button>
                </form>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
