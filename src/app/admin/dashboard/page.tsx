import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [studentCount, examCount, attemptCount] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.exam.count(),
    prisma.examAttempt.count(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-3xl font-bold">Administration</h1>
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-xl border p-5"><p className="text-sm text-muted-foreground">Students</p><p className="mt-2 text-3xl font-bold">{studentCount}</p></article>
        <article className="rounded-xl border p-5"><p className="text-sm text-muted-foreground">Exams</p><p className="mt-2 text-3xl font-bold">{examCount}</p></article>
        <article className="rounded-xl border p-5"><p className="text-sm text-muted-foreground">Attempts</p><p className="mt-2 text-3xl font-bold">{attemptCount}</p></article>
      </section>
    </div>
  );
}
