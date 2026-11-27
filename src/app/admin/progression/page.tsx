import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProgressionPage() {
  const exams = await prisma.exam.findMany({
    include: { attempts: { where: { status: "SUBMITTED" } } },
    orderBy: { sequence: "asc" },
  });
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold">Exam progression</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sequential exams unlock after the previous configured minimum score is met.</p>
      <section className="mt-6 space-y-3">
        {exams.map((exam) => (
          <article className="flex items-center justify-between rounded-xl border p-5" key={exam.id}>
            <div><p className="font-semibold">Test {exam.sequence}: {exam.title}</p><p className="text-sm text-muted-foreground">{exam.attempts.length} submitted attempts</p></div>
            <p className="text-sm">Minimum estimated score: {exam.minimumScore ?? "None"}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
