import { redirect } from "next/navigation";
import PracticePageHeader from "@/components/layout/practice-page-header";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { isQuizletFlashcardsEmbed } from "@/services/practice/quizlet-embed";
import { markPracticeQuizCompletedAction } from "@/actions/admin/practice-quiz-actions";

export const dynamic = "force-dynamic";

export default async function PracticeQuizzesPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const activities = await prisma.practiceQuiz.findMany({
    where: { published: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      completions: {
        where: { userId: session.sub },
        select: { id: true },
      },
    },
  });
  const quizzes = activities.filter(({ embedUrl }) => !isQuizletFlashcardsEmbed(embedUrl));

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Practice activities"
        title="Quizzes"
        description="Play interactive quizzes shared by your instructor."
      />
      <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        Complete these activities in order. Quizlet does not share scores with this app, so you must mark each activity complete yourself to unlock the next one.
      </p>
      <section aria-label="Available quizzes" className="space-y-6">
        {quizzes.map((quiz, index) => {
          const completed = quiz.completions.length > 0;
          const previousQuiz = quizzes[index - 1];
          const locked = Boolean(previousQuiz && !previousQuiz.completions.length);

          return (
            <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" key={quiz.id}>
              <h2 className="text-xl font-extrabold text-[#08264a]">{quiz.title}</h2>
              {quiz.description && <p className="mt-1 text-sm leading-6 text-slate-600">{quiz.description}</p>}
              {locked ? (
                <p className="mt-4 rounded-xl bg-slate-100 p-4 text-sm font-medium text-slate-600">
                  Locked · Complete “{previousQuiz?.title}” and mark it complete to unlock this activity.
                </p>
              ) : (
                <>
                  <iframe
                    className="mt-4 w-full rounded-2xl border-0"
                    height="500"
                    loading="lazy"
                    src={quiz.embedUrl}
                    title={`${quiz.title} Quizlet activity`}
                  />
                  <a
                    className="mt-3 inline-flex text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
                    href={quiz.embedUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Open activity in a new tab
                  </a>
                  {completed ? (
                    <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800" role="status">
                      Completed · next quiz unlocked
                    </p>
                  ) : (
                    <form action={markPracticeQuizCompletedAction} className="mt-4">
                      <input name="quizId" type="hidden" value={quiz.id} />
                      <button className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800" type="submit">
                        Mark activity complete
                      </button>
                    </form>
                  )}
                </>
              )}
            </article>
          );
        })}
        {!quizzes.length && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
            No quizzes are available right now.
          </p>
        )}
      </section>
    </main>
  );
}
