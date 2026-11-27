import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Flame,
  GraduationCap,
  Languages,
  Target,
} from "lucide-react";
import { getSession, requireSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import {
  getCurrentStreakCount,
  getUtcDateKey,
} from "@/services/gamification/record-learning-activity";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requireSession();
  const [
    attempts,
    dueCards,
    mistakes,
    progress,
    streak,
    activityCount,
    achievements,
  ] = await Promise.all([
    prisma.examAttempt.findMany({
      where: { userId: session.sub },
      orderBy: { startedAt: "desc" },
      take: 5,
    }),
    prisma.flashcard.count({
      where: { userId: session.sub, dueAt: { lte: new Date() } },
    }),
    prisma.mistakeRecord.count({
      where: { userId: session.sub, understood: false },
    }),
    prisma.studentProgress.findUnique({ where: { userId: session.sub } }),
    prisma.dailyStreak.findUnique({ where: { userId: session.sub } }),
    prisma.learningActivityCompletion.count({ where: { userId: session.sub } }),
    prisma.userAchievement.findMany({
      where: { userId: session.sub },
      orderBy: { earnedAt: "desc" },
      take: 4,
      include: {
        achievement: {
          select: { name: true, description: true, xpReward: true },
        },
      },
    }),
  ]);
  const currentStreak = getCurrentStreakCount(
    streak,
    getUtcDateKey(new Date()),
  );

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Student workspace"
        title="Your learning dashboard"
        description="Track your progress and jump back into your TOEFL preparation."
      />
      <section
        aria-label="Your learning progress"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <DashboardStat
          icon={<GraduationCap size={20} />}
          title="Mock exams"
          value={attempts.length}
          detail="Recent attempts"
          color="blue"
        />
        <DashboardStat
          icon={<Languages size={20} />}
          title="Vocabulary"
          value={dueCards}
          detail="Cards due for review"
          color="teal"
        />
        <DashboardStat
          icon={<Target size={20} />}
          title="Progress"
          value={`${progress?.totalXp ?? 0} XP`}
          detail={`${mistakes} mistakes to revisit`}
          color="amber"
        />
        <DashboardStat
          icon={<Flame size={20} />}
          title="Study streak"
          value={`${currentStreak} days`}
          detail={`${activityCount} activities completed`}
          color="teal"
        />
      </section>
      <section
        aria-label="Recent achievements"
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Achievements</h2>
            <p className="mt-1 text-sm text-slate-600">
              {achievements.length} recent milestones earned
            </p>
          </div>
          <span className="text-sm font-bold text-amber-700">
            Level {progress?.currentLevel ?? 1}
          </span>
        </div>
        {achievements.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {achievements.map(({ id, achievement }) => (
              <li className="rounded-xl bg-amber-50 p-4" key={id}>
                <p className="font-bold text-amber-950">{achievement.name}</p>
                <p className="mt-1 text-sm text-amber-900">
                  {achievement.description}
                </p>
                <p className="mt-2 text-xs font-bold text-amber-800">
                  +{achievement.xpReward} XP
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-slate-600">
            Complete a practice set or mock exam to earn your first milestone.
          </p>
        )}
      </section>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <Link
          className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md"
          href="/exams"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BookOpen size={20} />
            </span>
            <div>
              <h2 className="font-bold text-slate-900">
                Continue with a mock exam
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                View tests and resume an active attempt.
              </p>
            </div>
          </div>
          <ArrowRight
            className="shrink-0 text-blue-600 transition-transform group-hover:translate-x-1"
            size={18}
          />
        </Link>
        <Link
          className="group flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-200 hover:shadow-md"
          href="/practice"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Flame size={20} />
            </span>
            <div>
              <h2 className="font-bold text-slate-900">
                Practice a specific skill
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {currentStreak} day study streak · {mistakes} items to review
              </p>
            </div>
          </div>
          <ArrowRight
            className="shrink-0 text-teal-600 transition-transform group-hover:translate-x-1"
            size={18}
          />
        </Link>
      </section>
    </main>
  );
}

function DashboardStat({
  icon,
  title,
  value,
  detail,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  detail: string;
  color: "blue" | "teal" | "amber";
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    teal: "bg-teal-50 text-teal-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </span>
        <h2 className="font-semibold text-slate-700">{title}</h2>
      </div>
      <p className="mt-5 text-3xl font-extrabold tracking-tight text-[#08264a]">
        {value}
      </p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </article>
  );
}
