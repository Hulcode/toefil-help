import { prisma } from "@/lib/prisma";
import { createVocabularyWordAction } from "@/actions/vocabulary/admin-vocabulary-actions";

export const dynamic = "force-dynamic";

export default async function AdminVocabularyPage() {
  const words = await prisma.vocabularyWord.findMany({ orderBy: { word: "asc" } });
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-3xl font-bold">Vocabulary management</h1>
      <form action={createVocabularyWordAction} className="grid gap-3 rounded-xl border p-5 md:grid-cols-2">
        <input className="h-10 rounded-md border px-3" name="word" placeholder="Word" required />
        <input className="h-10 rounded-md border px-3" name="pronunciation" placeholder="Pronunciation" />
        <textarea className="min-h-20 rounded-md border p-3" name="definition" placeholder="Definition" required />
        <textarea className="min-h-20 rounded-md border p-3" name="exampleSentence" placeholder="Example sentence" />
        <select className="h-10 rounded-md border px-3" name="difficulty"><option>EASY</option><option>MEDIUM</option><option>HARD</option></select>
        <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground" type="submit">Create or update</button>
      </form>
      <section className="grid gap-3 md:grid-cols-2">
        {words.map((word) => <article className="rounded-xl border p-4" key={word.id}><h2 className="font-semibold">{word.word}</h2><p className="text-sm">{word.definition}</p></article>)}
      </section>
    </div>
  );
}
