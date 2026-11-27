import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  addQuestionToSectionAction,
  createBlueprintExamAction,
  publishExamAction,
  reorderExamAction,
  updateExamDraftAction,
  updateListeningScriptAction,
  updateReadingPassageAction,
} from "@/actions/exams/exam-actions";
import { DeleteExamForm } from "@/components/admin/delete-exam-form";
import { FullExamImportPanel } from "@/components/admin/full-exam-import-panel";
import {
  getPracticeExamValidationErrors,
  getSectionDurationLabel,
  TOEFL_PRACTICE_QUESTION_COUNTS,
  TOEFL_PRACTICE_SECTIONS,
} from "@/services/exams/toefl-blueprint";

export const dynamic = "force-dynamic";

export default async function AdminExamsPage() {
  const [exams, questions] = await Promise.all([
    prisma.exam.findMany({
      include: {
        vocabulary: { include: { vocabularyWord: true } },
        _count: { select: { attempts: true } },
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
                    listeningScript: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { sequence: "asc" },
    }),
    prisma.question.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      <header>
        <h1 className="text-3xl font-bold">Mock exams</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Build a complete four-section practice exam from your question bank, then publish it for students.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Published exams appear to students in the order shown below. Use each exam&apos;s order control to move it.
        </p>
      </header>

      <section aria-labelledby="exam-creation-steps" className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <h2 className="font-semibold text-blue-950" id="exam-creation-steps">How to create an exam</h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-6 text-blue-950">
          <li>For one complete exam at once, use the full-exam AI prompt and JSON import below.</li>
          <li>For a manual draft, prepare questions in the <Link className="font-semibold underline" href="/admin/question-bank">Question bank</Link>, then create a four-section draft here.</li>
          <li>In <strong>Review and manage draft</strong>, add questions to the matching section. A standard exam needs Reading 50, Listening 47, Writing 12, and Speaking 11 questions.</li>
          <li>Use the required task types shown for each section. Publish is enabled only when the counts, order, and timers are valid.</li>
        </ol>
        <p className="mt-3 text-xs leading-5 text-blue-900">
          The full-exam importer creates a draft and assigns all questions automatically. The question-bank importer still creates standalone bank questions.
        </p>
      </section>

      <FullExamImportPanel />

      <section className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold">Create a draft manually</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use this when you want to add and arrange questions yourself.</p>
        </div>
        <form action={createBlueprintExamAction} className="flex flex-col gap-3 rounded-xl border p-5 sm:flex-row">
          <input className="h-10 flex-1 rounded-md border px-3" name="title" placeholder="Exam title" required />
          <button className="h-10 rounded-md bg-primary px-5 text-primary-foreground" type="submit">Create four-section draft</button>
        </form>
      </section>

      <section className="space-y-4">
        {exams.map((exam, index) => {
          const publishErrors = getPracticeExamValidationErrors(exam.sections.map((section) => ({
            skill: section.skill,
            durationSec: section.durationSec,
            position: section.position,
            questionTypes: section.questions.map(({ question }) => question.questionType),
            questionSkills: section.questions.map(({ question }) => question.skill),
          })));
          const canPublish = exam.status === "PUBLISHED" || publishErrors.length === 0;
          return (
          <article className="rounded-xl border p-5" key={exam.id}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold">{index + 1}. {exam.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {exam.status} · {exam.sections.reduce((sum, section) => sum + section.questions.length, 0)} questions · {exam._count.attempts} attempts · 87 minutes
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <form action={reorderExamAction} className="flex items-center gap-2">
                  <input name="examId" type="hidden" value={exam.id} />
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    Order
                    <select
                      aria-label={`Order for ${exam.title}`}
                      className="h-9 rounded-md border bg-background px-2 text-foreground"
                      defaultValue={String(index + 1)}
                      name="position"
                    >
                      {exams.map((_, positionIndex) => (
                        <option key={positionIndex + 1} value={positionIndex + 1}>
                          {positionIndex + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="h-9 rounded-md border px-3" type="submit">Move</button>
                </form>
                <form action={publishExamAction}>
                  <input type="hidden" name="examId" value={exam.id} />
                  <input type="hidden" name="publish" value={exam.status === "PUBLISHED" ? "false" : "true"} />
                  <button className="h-9 rounded-md border px-4 disabled:cursor-not-allowed disabled:opacity-50" disabled={!canPublish} type="submit">
                    {exam.status === "PUBLISHED" ? "Unpublish" : "Publish after review"}
                  </button>
                </form>
                <DeleteExamForm examId={exam.id} title={exam.title} attemptCount={exam._count.attempts} />
              </div>
            </div>

            {exam.status === "DRAFT" && publishErrors.length > 0 && (
              <p className="mt-2 text-sm text-amber-700">
                Finish the full blueprint before publishing: {publishErrors[0]}
              </p>
            )}

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {TOEFL_PRACTICE_SECTIONS.map((standardSection, index) => {
                const section = exam.sections[index];
                return (
                  <div className="rounded-lg bg-muted/40 p-3" key={standardSection.skill}>
                    <p className="font-medium">{index + 1}. {standardSection.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {getSectionDurationLabel(standardSection.durationSec)} · {section?.questions.length ?? 0}/{TOEFL_PRACTICE_QUESTION_COUNTS[standardSection.skill]} questions
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      Required task types: {standardSection.taskTypes.map(formatTaskType).join(", ")}
                    </p>
                  </div>
                );
              })}
            </div>

            {exam.status === "DRAFT" && (
              <details className="mt-4 rounded-lg border p-4">
                <summary className="cursor-pointer font-medium">Review and manage draft</summary>
                <form action={updateExamDraftAction} className="mt-4 grid gap-2 sm:grid-cols-2">
                  <input type="hidden" name="examId" value={exam.id} />
                  <input className="h-9 rounded-md border px-3" name="title" defaultValue={exam.title} required />
                  <input className="h-9 rounded-md border px-3" name="description" defaultValue={exam.description ?? ""} placeholder="Description" />
                  <button className="h-9 justify-self-start rounded-md border px-3 sm:col-span-2" type="submit">Save details</button>
                </form>

                <div className="mt-5 space-y-3">
                  {exam.sections.map((section) => (
                    <section className="rounded-lg border p-3" key={section.id}>
                      <h3 className="font-medium">{section.position}. {section.title} · {getSectionDurationLabel(section.durationSec)}</h3>
                      <div className="mt-3 space-y-2">
                        {section.questions.map(({ question, position }) => (
                          <details className="rounded-md bg-muted/30 p-3" key={question.id}>
                            <summary className="cursor-pointer text-sm font-medium">
                              {position}. {question.prompt} <span className="font-normal text-muted-foreground">· {question.questionType}</span>
                            </summary>
                            <div className="mt-3 space-y-3 text-sm">
                              {question.instructions && <p>{question.instructions}</p>}
                              {question.readingPassage && (
                                <div className="rounded-md border p-3">
                                  <p className="font-semibold">{question.readingPassage.title}</p>
                                  <p className="mt-1 whitespace-pre-wrap">{question.readingPassage.content}</p>
                                  <form action={updateReadingPassageAction} className="mt-3 grid gap-2">
                                    <input type="hidden" name="passageId" value={question.readingPassage.id} />
                                    <input className="h-9 rounded-md border px-3" name="title" defaultValue={question.readingPassage.title} required />
                                    <textarea className="min-h-28 rounded-md border p-3" name="content" defaultValue={question.readingPassage.content} required />
                                    <button className="h-8 justify-self-start rounded-md border px-3" type="submit">Save passage</button>
                                  </form>
                                </div>
                              )}
                              {question.listeningScript && (
                                <div className="rounded-md border p-3">
                                  <p className="font-semibold">{question.listeningScript.title} · Listening script</p>
                                  <p className="mt-1 whitespace-pre-wrap">{question.listeningScript.transcript}</p>
                                  <form action={updateListeningScriptAction} className="mt-3 grid gap-2">
                                    <input type="hidden" name="scriptId" value={question.listeningScript.id} />
                                    <input className="h-9 rounded-md border px-3" name="title" defaultValue={question.listeningScript.title} required />
                                    <textarea className="min-h-28 rounded-md border p-3" name="transcript" defaultValue={question.listeningScript.transcript} required />
                                    <input className="h-9 rounded-md border px-3" name="durationSec" type="number" min="1" defaultValue={question.listeningScript.durationSec ?? 120} required />
                                    <button className="h-8 justify-self-start rounded-md border px-3" type="submit">Save script</button>
                                  </form>
                                </div>
                              )}
                              {question.options.map((option) => (
                                <p key={option.id} className={option.id === question.correctAnswerId ? "font-semibold text-emerald-700" : ""}>
                                  {option.position}. {option.text}{option.id === question.correctAnswerId ? " · Correct answer" : ""}
                                </p>
                              ))}
                              {question.explanation && <p><strong>Explanation:</strong> {question.explanation}</p>}
                              <InstructorGuidance metadata={question.metadata} />
                            </div>
                          </details>
                        ))}
                      </div>
                      <form action={addQuestionToSectionAction} className="mt-3 flex flex-wrap gap-2">
                        <input type="hidden" name="sectionId" value={section.id} />
                        <select className="h-9 min-w-48 flex-1 rounded-md border px-2" name="questionId" required>
                          {questions.filter((question) => question.skill === section.skill).map((question) => (
                            <option value={question.id} key={question.id}>{question.prompt.slice(0, 90)}</option>
                          ))}
                        </select>
                        <input className="h-9 w-24 rounded-md border px-2" name="position" type="number" min="1" placeholder="Position" required />
                        <button className="h-9 rounded-md border px-3" type="submit">Add question</button>
                      </form>
                    </section>
                  ))}
                </div>
              </details>
            )}
          </article>
          );
        })}
        {!exams.length && <p className="rounded-xl border p-6 text-sm text-muted-foreground">No exams created.</p>}
      </section>
    </div>
  );
}

function formatTaskType(type: string) {
  return type.toLowerCase().split("_").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
}

function InstructorGuidance({ metadata }: { metadata: unknown }) {
  if (!metadata || typeof metadata !== "object") return null;
  const guidance = "answerGuidance" in metadata && typeof metadata.answerGuidance === "string"
    ? metadata.answerGuidance
    : null;
  const criteria = "evaluationCriteria" in metadata && Array.isArray(metadata.evaluationCriteria)
    ? metadata.evaluationCriteria.filter((item): item is string => typeof item === "string")
    : [];
  if (!guidance && !criteria.length) return null;
  return (
    <aside className="rounded-md bg-muted/40 p-3">
      {guidance && <p><strong>Self-review guidance:</strong> {guidance}</p>}
      {criteria.length > 0 && <p className="mt-1"><strong>Self-review points:</strong> {criteria.join(" · ")}</p>}
    </aside>
  );
}
