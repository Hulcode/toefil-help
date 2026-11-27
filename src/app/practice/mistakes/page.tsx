import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { markMistakeUnderstoodAction } from "@/actions/practice/practice-actions";
import { Brain, CircleCheck } from "lucide-react";
import PracticePageHeader from "@/components/layout/practice-page-header";

export const dynamic = "force-dynamic";

export default async function MistakesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const mistakes = await prisma.mistakeRecord.findMany({
    where: { userId: session.sub },
    orderBy: { createdAt: "desc" },
  });
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Learn from every attempt"
        title="Mistake notebook"
        description="Revisit challenging questions, compare your answer with the explanation, and track what you have mastered."
      />
      <section aria-label="Recorded mistakes" className="space-y-4">
        {mistakes.map((mistake) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={mistake.id}>
            <div className="flex items-start gap-3">
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mistake.understood ? "bg-teal-50 text-teal-600" : "bg-amber-50 text-amber-600"}`}>
                {mistake.understood ? <CircleCheck size={20} /> : <Brain size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-6 text-slate-900">{mistake.originalPrompt}</p>
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                  <span className="font-semibold">Your answer:</span> {mistake.studentAnswer ?? "No answer"}
                </p>
                {mistake.explanation && <p className="mt-3 text-sm leading-6 text-slate-600">{mistake.explanation}</p>}
                {!mistake.understood && (
                  <form action={markMistakeUnderstoodAction} className="mt-4">
                    <input type="hidden" name="mistakeId" value={mistake.id} />
                    <button className="h-9 rounded-lg border border-blue-200 px-3 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50" type="submit">
                      Mark understood
                    </button>
                  </form>
                )}
              </div>
            </div>
          </article>
        ))}
        {!mistakes.length && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-600">
            No mistakes recorded. Keep practicing and your missed questions will appear here.
          </p>
        )}
      </section>
    </main>
  );
}
