import {
  deletePracticeQuizAction,
  setPracticeQuizPublishedAction,
  updatePracticeQuizAction,
} from "@/actions/admin/practice-quiz-actions";
import { PracticeQuizCreateForm } from "@/components/admin/practice-quiz-create-form";
import { prisma } from "@/lib/prisma";
import { isQuizletFlashcardsEmbed } from "@/services/practice/quizlet-embed";

export const dynamic = "force-dynamic";

export default async function AdminQuizzesPage() {
  const quizzes = await prisma.practiceQuiz.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <header>
        <h1 className="text-3xl font-bold">Quizlet activities</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add a Flashcards embed to show it in Vocabulary, or add Match and other activities to show them in Practice Quizzes.
        </p>
      </header>

      <PracticeQuizCreateForm />

      <section aria-label="Managed Quizlet activities" className="space-y-4">
        {quizzes.map((quiz) => (
          <article className="rounded-xl border p-5" key={quiz.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{quiz.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{quiz.published ? "Published" : "Unpublished"}</p>
                <p className="mt-1 text-xs font-medium text-blue-700">
                  {isQuizletFlashcardsEmbed(quiz.embedUrl) ? "Vocabulary · Flashcards" : "Practice Quizzes · Activity"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={setPracticeQuizPublishedAction}>
                  <input name="quizId" type="hidden" value={quiz.id} />
                  <input name="published" type="hidden" value={String(!quiz.published)} />
                  <button className="h-9 rounded-md border px-3 text-sm" type="submit">
                    {quiz.published ? "Unpublish" : "Publish"}
                  </button>
                </form>
                <form action={deletePracticeQuizAction}>
                  <input name="quizId" type="hidden" value={quiz.id} />
                  <button className="h-9 rounded-md border border-red-200 px-3 text-sm text-red-700" type="submit">Delete</button>
                </form>
              </div>
            </div>
            <details className="mt-4 rounded-lg border p-4">
              <summary className="cursor-pointer text-sm font-medium">Edit Quizlet activity</summary>
              <form action={updatePracticeQuizAction} className="mt-4 grid gap-3">
                <input name="quizId" type="hidden" value={quiz.id} />
                <label className="grid gap-1 text-sm font-medium">
                  Quiz title
                  <input className="h-10 rounded-md border px-3" maxLength={120} name="title" defaultValue={quiz.title} required />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  Description
                  <textarea className="min-h-20 rounded-md border p-3" maxLength={1000} name="description" defaultValue={quiz.description ?? ""} />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  Quizlet embed URL or iframe code
                  <textarea className="min-h-24 rounded-md border p-3 font-mono text-xs" name="embedInput" defaultValue={quiz.embedUrl} required />
                </label>
                <button className="h-9 justify-self-start rounded-md border px-3 text-sm" type="submit">Save changes</button>
              </form>
            </details>
          </article>
        ))}
        {!quizzes.length && <p className="rounded-xl border p-6 text-sm text-muted-foreground">No Quizlet activities have been added.</p>}
      </section>
    </div>
  );
}
