import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { reviewFlashcardAction } from "@/actions/vocabulary/vocabulary-actions";
import { Languages } from "lucide-react";
import PracticePageHeader from "@/components/layout/practice-page-header";
import { isQuizletFlashcardsEmbed } from "@/services/practice/quizlet-embed";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const [cards, quizletActivities] = await Promise.all([
    prisma.flashcard.findMany({
      where: { userId: session.sub, dueAt: { lte: new Date() } },
      include: { word: true },
      orderBy: { dueAt: "asc" },
      take: 20,
    }),
    prisma.practiceQuiz.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const quizletFlashcards = quizletActivities.filter(({ embedUrl }) => isQuizletFlashcardsEmbed(embedUrl));
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Build your word bank"
        title="Vocabulary review"
        description="Review due words and explore instructor-shared Quizlet flashcard sets."
      />
      <section aria-label="Due vocabulary cards" className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={card.id}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Languages size={20} /></span>
            <h2 className="mt-4 text-2xl font-extrabold text-[#08264a]">{card.word.word}</h2>
            {card.word.pronunciation && <p className="mt-1 text-sm text-slate-500">{card.word.pronunciation}</p>}
            <p className="mt-4 leading-6 text-slate-700">{card.word.definition}</p>
            {card.word.exampleSentence && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm italic leading-6 text-slate-600">{card.word.exampleSentence}</p>}
            <form action={reviewFlashcardAction} className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <input type="hidden" name="flashcardId" value={card.id} />
              {[1, 3, 5].map((quality) => (
                <button className="h-9 rounded-lg border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700" name="quality" value={quality} type="submit" key={quality}>
                  {quality === 1 ? "Again" : quality === 3 ? "Good" : "Easy"}
                </button>
              ))}
            </form>
          </article>
        ))}
        {!cards.length && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8">
            <p className="text-sm text-slate-600">
              No app vocabulary cards are due. Quizlet flashcard sets are shown below.
            </p>
            <p className="mt-2 text-sm text-slate-600">
              Match and other Quizlet activities are in Practice Quizzes.
            </p>
            <Link
              className="mt-4 inline-flex h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
              href="/practice/quizzes"
            >
              Open Quizlet quizzes
            </Link>
          </div>
        )}
      </section>
      <section aria-label="Quizlet flashcards" className="mt-8 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-[#08264a]">Quizlet Flashcards</h2>
          <p className="mt-1 text-sm text-slate-600">Study sets shared by your instructor.</p>
        </div>
        {quizletFlashcards.map((quiz) => (
          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" key={quiz.id}>
            <h3 className="text-lg font-bold text-[#08264a]">{quiz.title}</h3>
            {quiz.description && <p className="mt-1 text-sm leading-6 text-slate-600">{quiz.description}</p>}
            <iframe
              className="mt-4 w-full rounded-2xl border-0"
              height="500"
              loading="lazy"
              src={quiz.embedUrl}
              title={`${quiz.title} Quizlet flashcards`}
            />
            <a
              className="mt-3 inline-flex text-sm font-semibold text-blue-700 underline-offset-4 hover:underline"
              href={quiz.embedUrl}
              rel="noreferrer"
              target="_blank"
            >
              Open flashcards in a new tab
            </a>
          </article>
        ))}
        {!quizletFlashcards.length && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No Quizlet Flashcards sets have been added yet. Ask your instructor to add the set&apos;s Flashcards embed URL in Practice quizzes.
          </p>
        )}
      </section>
    </main>
  );
}
