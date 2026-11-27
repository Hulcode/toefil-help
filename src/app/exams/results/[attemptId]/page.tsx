import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CircleCheck, CircleX, Clock3 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import StudentNavigation from "@/components/layout/student-navigation";
import SelfRatingControl from "./self-rating-control";
import {
  PRACTICE_RUBRICS,
  readCriterionScores,
} from "@/services/scoring/practice-rubric";
import AssessmentMark from "@/components/student/assessment-mark";

export const dynamic = "force-dynamic";

export default async function ResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { attemptId } = await params;
  const attempt = await prisma.examAttempt.findFirst({
    where: { id: attemptId, userId: session.sub },
    include: {
      exam: {
        include: {
          sections: {
            orderBy: { position: "asc" },
            include: {
              questions: {
                orderBy: { position: "asc" },
                include: { question: { include: { options: true } } },
              },
            },
          },
        },
      },
      sectionResults: { include: { section: true } },
      answers: { include: { question: { include: { options: true } } } },
      speakingSubmissions: {
        include: { evaluations: { orderBy: { createdAt: "desc" }, take: 1 } },
      },
      writingSubmissions: {
        include: { evaluations: { orderBy: { createdAt: "desc" }, take: 1 } },
      },
    },
  });
  if (!attempt) redirect("/exams");
  if (attempt.status === "IN_PROGRESS") redirect(`/exams/${attempt.examId}/attempt/${attemptId}`);
  if (attempt.status !== "SUBMITTED") redirect("/exams");
  const objectiveRawScore = attempt.sectionResults.reduce((total, result) => total + result.rawScore, 0);
  const objectiveMaxScore = attempt.sectionResults.reduce((total, result) => total + result.maxScore, 0);

  return (
    <div className="min-h-screen bg-[#f3f7fc]">
      <StudentNavigation active="exams" />
      <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
        <header className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-[#062349] via-[#154b88] to-[#2166c2] px-6 py-7 text-white shadow-sm sm:px-8 sm:py-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">Independent practice · {attempt.exam.title}</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Exam results and review</h1>
          <p className="mt-2 text-sm text-slate-200">Review your answers, answer keys, and self-review notes from this attempt.</p>
        </header>
        <section className="grid gap-4 md:grid-cols-[0.8fr_1.2fr]">
          <article className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="rounded-xl bg-[#08264a] p-4">
              <AssessmentMark
                label="Overall objective mark"
                maxScore={objectiveMaxScore}
                score={objectiveRawScore}
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-500">Unofficial TOEFL estimate</p>
              <p className="mt-1 text-4xl font-extrabold text-[#08264a]">
                {attempt.estimatedScore ?? "—"}<span className="text-lg font-semibold text-slate-400"> / 120</span>
              </p>
            </div>
            <p className="text-sm leading-6 text-slate-600">
              The percentage mark is based on automatically scored questions. Speaking and extended writing are excluded; any instructor rubric marks appear with those responses below. Neither score is an official TOEFL score.
            </p>
            <Link className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 hover:text-blue-700" href="/exams">
              <ArrowLeft size={16} /> Back to mock exams
            </Link>
          </article>
          <section aria-label="Section scores" className="grid gap-3 sm:grid-cols-2">
            {attempt.sectionResults.map((result) => (
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={result.id}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{result.section.title}</p>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Clock3 size={18} /></span>
                </div>
                <p className="mt-4 text-2xl font-extrabold text-[#08264a]">{result.rawScore}<span className="text-base font-medium text-slate-400"> / {result.maxScore}</span></p>
                <p className="mt-1 text-xs text-slate-500">Objectively scored questions</p>
              </article>
            ))}
          </section>
        </section>
        <section aria-label="Question review" className="mt-8 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Answer review</p>
            <h2 className="mt-1 text-2xl font-extrabold text-[#08264a]">Review your responses</h2>
          </div>
        {attempt.exam.sections.flatMap((section) => section.questions).map(({ question }) => {
          const answer = attempt.answers.find((item) => item.questionId === question.id);
          const metadata = question.metadata && typeof question.metadata === "object"
            ? question.metadata as Record<string, unknown>
            : {};
          const manual = question.skill === "SPEAKING" ||
            (question.skill === "WRITING" &&
              question.questionType !== "BUILD_A_SENTENCE" &&
              question.questionType !== "COMPLETE_THE_WORDS");
          const selected = question.options.find((option) => option.id === answer?.optionId);
          const correct = question.options.find((option) => option.id === question.correctAnswerId);
          const answerKey = typeof metadata.answerKey === "string" ? metadata.answerKey : correct?.text;
          const answerStatus = !answer
            ? "Not answered"
            : answer.isCorrect === true
              ? "Correct"
              : answer.isCorrect === false
                ? "Incorrect"
                : "Not scored";
          const sampleResponse = typeof metadata.sampleResponse === "string" ? metadata.sampleResponse : null;
          const guidance = typeof metadata.answerGuidance === "string" ? metadata.answerGuidance : null;
          const criteria = Array.isArray(metadata.evaluationCriteria)
            ? metadata.evaluationCriteria.filter((item): item is string => typeof item === "string")
            : [];
          const submission = question.skill === "SPEAKING"
            ? attempt.speakingSubmissions.find((item) => item.questionId === question.id)
            : attempt.writingSubmissions.find((item) => item.questionId === question.id);
          const evaluation = submission?.evaluations[0];
          const rubricSkill = question.skill === "SPEAKING" ? "speaking" : "writing";
          const criterionScores = evaluation
            ? readCriterionScores(evaluation.criterionScores, rubricSkill)
            : null;
          return (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={question.id}>
              <div className="flex items-start gap-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${answer?.isCorrect === true ? "bg-emerald-50 text-emerald-600" : answer?.isCorrect === false ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
                  {answer?.isCorrect === true ? <CircleCheck size={18} /> : answer?.isCorrect === false ? <CircleX size={18} /> : <Clock3 size={18} />}
                </span>
                <p className="font-semibold leading-6 text-slate-900">{question.prompt}</p>
              </div>
              {manual ? (
                <div className="mt-3 space-y-2 text-sm">
                  <p className="rounded-xl bg-slate-50 p-3 text-slate-700">
                    This response is for self-review only; it is not graded.{" "}
                    {question.skill === "SPEAKING" && answer?.answerText?.startsWith("https://")
                      ? <a className="underline" href={answer.answerText} rel="noreferrer" target="_blank">Open your recording</a>
                      : <span>Your response: {answer?.answerText || "No response submitted."}</span>}
                  </p>
                  {sampleResponse && <p className="whitespace-pre-line"><strong>Sample response:</strong> {sampleResponse}</p>}
                  {guidance && <p><strong>Self-review guidance:</strong> {guidance}</p>}
                  {criteria.length > 0 && <p><strong>Self-review points:</strong> {criteria.join(" · ")}</p>}
                  {submission && evaluation ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
                      <p className="font-semibold">Overall practice score: {evaluation.score} / 4 · unofficial</p>
                      {criterionScores && (
                        <dl className="mt-2 grid gap-2 sm:grid-cols-3">
                          {PRACTICE_RUBRICS[rubricSkill].map((criterion) => (
                            <div className="rounded-lg bg-white/70 p-2" key={criterion.id}>
                              <dt className="text-xs font-semibold">{criterion.name}</dt>
                              <dd className="font-bold">{criterionScores[criterion.id]} / 4</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      <p className="mt-1 whitespace-pre-line">{evaluation.feedback}</p>
                    </div>
                  ) : submission ? (
                    <p className="font-medium text-blue-700">Submitted for instructor review.</p>
                  ) : null}
                  {answer && (
                    <SelfRatingControl
                      attemptId={attemptId}
                      questionId={question.id}
                      initialRating={answer.selfRating}
                    />
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-2 text-sm">
                  <p className={answer?.isCorrect === true ? "text-emerald-700" : answer?.isCorrect === false ? "text-red-700" : "text-slate-500"}>
                    Your answer: {selected?.text ?? answer?.answerText ?? "No answer"}
                    {" · "}{answerStatus}
                  </p>
                  {answerKey && <p><strong>Correct answer:</strong> {answerKey}</p>}
                  {question.explanation && <p><strong>Explanation:</strong> {question.explanation}</p>}
                </div>
              )}
            </article>
          );
        })}
      </section>
      </main>
    </div>
  );
}
