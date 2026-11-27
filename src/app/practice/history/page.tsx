import Link from "next/link";
import { redirect } from "next/navigation";
import PracticePageHeader from "@/components/layout/practice-page-header";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import AssessmentMark from "@/components/student/assessment-mark";

export const dynamic = "force-dynamic";

export default async function PracticeHistoryPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const attempts = await prisma.objectivePracticeAttempt.findMany({
    where: { userId: session.sub, status: "SUBMITTED" },
    orderBy: { submittedAt: "desc" },
    take: 50,
    include: {
      answers: {
        orderBy: { position: "asc" },
        select: {
          questionId: true,
          prompt: true,
          userAnswer: true,
          correctAnswer: true,
          explanation: true,
          isCorrect: true,
        },
      },
    },
  });

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Your learning record"
        title="Practice history"
        description="Review saved Reading and Listening results, answers, and explanations."
      />
      {attempts.length ? (
        <ol className="mt-7 space-y-4">
          {attempts.map((attempt) => (
            <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={attempt.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">{attempt.skill}</p>
                  <h2 className="mt-1 text-lg font-extrabold text-slate-900">{attempt.setTitle}</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Completed {attempt.submittedAt?.toLocaleString() ?? "recently"}
                  </p>
                </div>
                <div className="w-full max-w-[190px]">
                  <AssessmentMark score={attempt.score ?? 0} maxScore={attempt.maxScore ?? attempt.answers.length} />
                </div>
              </div>
              <details className="mt-4 border-t border-slate-100 pt-4">
                <summary className="cursor-pointer text-sm font-bold text-blue-700">
                  Review {attempt.answers.length} answers
                </summary>
                <ol className="mt-4 space-y-3">
                  {attempt.answers.map((answer, index) => (
                    <li className="rounded-xl border border-slate-200 p-4" key={answer.questionId}>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Question {index + 1}</p>
                      <h3 className="mt-1 font-semibold text-slate-900">{answer.prompt}</h3>
                      <p className={`mt-3 text-sm font-semibold ${answer.isCorrect ? "text-emerald-700" : "text-red-700"}`}>
                        {answer.isCorrect ? "Correct" : "Incorrect"} · Your answer: {answer.userAnswer || "Not answered"}
                      </p>
                      <p className="mt-1 text-sm text-slate-700">Correct answer: {answer.correctAnswer ?? "—"}</p>
                      {answer.explanation && <p className="mt-2 text-sm leading-6 text-slate-600">{answer.explanation}</p>}
                    </li>
                  ))}
                </ol>
              </details>
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-7 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-semibold text-slate-800">No completed practice sets yet.</p>
          <p className="mt-2 text-sm text-slate-600">Your completed Reading and Listening work will appear here.</p>
          <div className="mt-4 flex justify-center gap-3">
            <Link className="font-bold text-blue-700 hover:text-blue-900" href="/practice/reading">Reading</Link>
            <Link className="font-bold text-blue-700 hover:text-blue-900" href="/practice/listening">Listening</Link>
          </div>
        </div>
      )}
    </main>
  );
}
