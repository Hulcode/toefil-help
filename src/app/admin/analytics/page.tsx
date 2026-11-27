import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export default async function AdminAnalyticsPage() {
  const [
    activeUsers,
    submittedAttempts,
    averageAttempt,
    mistakes,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT", status: "ACTIVE" } }),
    prisma.examAttempt.count({ where: { status: "SUBMITTED" } }),
    prisma.examAttempt.aggregate({
      where: { status: "SUBMITTED" },
      _avg: { estimatedScore: true },
    }),
    prisma.mistakeRecord.count({ where: { understood: false } }),
  ]);
  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold">Analytics</h1>
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          ["Active students", activeUsers],
          ["Submitted attempts", submittedAttempts],
          [
            "Average estimated score",
            averageAttempt._avg.estimatedScore
              ? Math.round(averageAttempt._avg.estimatedScore)
              : "—",
          ],
          ["Unresolved mistakes", mistakes],
        ].map(([label, value]) => (
          <article className="rounded-xl border p-5" key={String(label)}>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-3xl font-bold">{value}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
