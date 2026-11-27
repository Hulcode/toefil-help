import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  Headphones,
  Layers3,
  Mic2,
  PenLine,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { startExamAction } from "@/actions/exams/exam-actions";
import { isPassingSectionResults } from "@/services/practice/sequencing";
import StudentNavigation from "@/components/layout/student-navigation";

export const dynamic = "force-dynamic";

const practiceSections = [
  {
    skill: "READING",
    title: "Reading",
    description: "Read in daily life and understand academic passages.",
    href: "/practice/reading",
    icon: BookOpen,
    color: "blue",
  },
  {
    skill: "LISTENING",
    title: "Listening",
    description: "Practice conversations, announcements, and academic talks.",
    href: "/practice/listening",
    icon: Headphones,
    color: "teal",
  },
  {
    skill: "WRITING",
    title: "Writing",
    description: "Build sentences, write emails, and join academic discussions.",
    href: "/practice/writing",
    icon: PenLine,
    color: "amber",
  },
  {
    skill: "SPEAKING",
    title: "Speaking",
    description: "Listen, repeat, and record your spoken responses.",
    href: "/practice/speaking",
    icon: Mic2,
    color: "violet",
  },
] as const;

export default async function ExamsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const exams = await prisma.exam.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { sequence: "asc" },
    include: {
      sections: {
        orderBy: { position: "asc" },
        include: { questions: { select: { questionId: true } } },
      },
    },
  });
  const [activeAttempts, submittedAttempts] = exams.length
    ? await Promise.all([
      prisma.examAttempt.findMany({
        where: { userId: session.sub, status: "IN_PROGRESS", examId: { in: exams.map((exam) => exam.id) } },
        orderBy: { startedAt: "desc" },
        select: { id: true, examId: true },
      }),
      prisma.examAttempt.findMany({
        where: { userId: session.sub, status: "SUBMITTED", examId: { in: exams.map((exam) => exam.id) } },
        select: { examId: true, sectionResults: { select: { rawScore: true, maxScore: true } } },
      }),
    ])
    : [[], []];
  const activeAttemptByExam = new Map<string, string>();
  for (const attempt of activeAttempts) {
    if (!activeAttemptByExam.has(attempt.examId)) activeAttemptByExam.set(attempt.examId, attempt.id);
  }
  const passedExamIds = new Set(submittedAttempts
    .filter((attempt) => isPassingSectionResults(attempt.sectionResults))
    .map((attempt) => attempt.examId));

  const sectionCounts: Record<(typeof practiceSections)[number]["skill"], number> = {
    READING: 0,
    LISTENING: 0,
    WRITING: 0,
    SPEAKING: 0,
  };
  for (const exam of exams) {
    for (const section of exam.sections) sectionCounts[section.skill] += 1;
  }
  const firstExam = exams[0];

  return (
    <main className="min-h-screen bg-white text-slate-950">
      <StudentNavigation active="exams" />

      <section className="overflow-hidden bg-[#062349] text-white">
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:pb-16 sm:pt-10">
          <div className="mb-12 flex items-center gap-2 text-xs text-slate-400">
            <Link className="hover:text-white" href="/dashboard">Home</Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">Practice tests</span>
          </div>
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
              Independent TOEFL iBT practice
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Build confidence with full-length mock exams
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              Practice all four TOEFL skills under timed conditions, then focus on individual sections at your own pace.
            </p>
          </div>
          <div className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard value={exams.length} label="Published tests" accent="text-teal-300" />
            <StatCard value={practiceSections.length} label="TOEFL skills" accent="text-blue-300" />
            <StatCard value={firstExam ? firstExam.sections.length : 0} label="Sections per test" accent="text-amber-300" />
            <StatCard value="1-6" label="Score scale" accent="text-lime-300" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12 sm:py-14" id="full-tests">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Practice under exam conditions</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#08264a] sm:text-3xl">Full-Length Mock Exams</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            Complete all four sections in order. Your active test and answers are saved so you can continue later.
          </p>
          <p className="mt-1 text-xs text-slate-500">Independent practice material; not an official TOEFL or ETS examination.</p>
        </div>

        <div className="space-y-4">
          {exams.map((exam, index) => {
            const activeAttemptId = activeAttemptByExam.get(exam.id);
            const previousExam = exams[index - 1];
            const locked = Boolean(previousExam && !passedExamIds.has(previousExam.id));
            const passed = passedExamIds.has(exam.id);
            const questionCount = exam.sections.reduce((total, section) => total + section.questions.length, 0);
            const durationSec = exam.sections.reduce((total, section) => total + section.durationSec, 0);
            const durationLabel = `${Math.floor(durationSec / 60)} min`;

            return (
              <article className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm" key={exam.id}>
                <div className="relative overflow-hidden bg-gradient-to-r from-[#062349] via-[#2366c5] to-[#69ded4] px-6 py-7 text-white sm:px-8 sm:py-8">
                  <div aria-hidden="true" className="absolute -right-10 -top-20 h-56 w-56 rounded-full border-[32px] border-white/10" />
                  <div className="relative">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="rounded-full bg-teal-300/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-100">
                        {passed ? "Passed · 50%+" : locked ? "Locked" : "Independent practice"}
                      </span>
                      <span className="text-sm text-white/80">{exam.sections.length} sections included</span>
                    </div>
                    <h3 className="mt-4 text-2xl font-extrabold sm:text-3xl">{exam.title}</h3>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-white/80">
                      {exam.description ?? "Practice Reading, Listening, Writing, and Speaking with timed sections and saved progress."}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <ExamStat icon={<Layers3 size={15} />} value={String(exam.sections.length)} label="Sections" />
                      <ExamStat icon={<Clock3 size={15} />} value={durationLabel} label="Timed" />
                      <ExamStat icon={<BookOpen size={15} />} value={String(questionCount)} label="Questions" />
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 bg-white px-5 py-4 sm:px-7">
                  <div className="flex flex-wrap gap-2">
                    {practiceSections.map(({ skill, title }) => (
                      <span className={`rounded-full px-3 py-1 text-xs font-medium ${skillBadgeClass(skill)}`} key={skill}>{title}</span>
                    ))}
                  </div>
                  {activeAttemptId ? (
                    <Link className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700" href={`/exams/${exam.id}/attempt/${activeAttemptId}`}>
                      Continue test <ArrowRight size={16} />
                    </Link>
                  ) : locked && previousExam ? (
                    <div className="max-w-sm text-right">
                      <p className="text-sm font-semibold text-slate-700">Locked</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Score at least 50% on “{previousExam.title}” to unlock this exam.
                      </p>
                      <button className="mt-2 inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-slate-300 px-4 py-2.5 text-sm font-bold text-slate-600" disabled type="button">
                        Start mock test <ArrowRight size={16} />
                      </button>
                    </div>
                  ) : (
                    <form action={startExamAction}>
                      <input name="examId" type="hidden" value={exam.id} />
                      <button className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700" type="submit">
                        {passed ? "Retake mock test" : "Start mock test"} <ArrowRight size={16} />
                      </button>
                    </form>
                  )}
                </div>
              </article>
            );
          })}
          {!exams.length && (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-sm text-slate-600">
              No published mock exams are available yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      <section className="bg-white px-5 pb-14 sm:pb-16" id="practice-sections">
        <div className="mx-auto max-w-6xl border-t border-slate-100 pt-11">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Choose a skill to practice</p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#08264a] sm:text-3xl">Practice by Section</h2>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 sm:text-base">
            Focus on one skill at a time with targeted practice drawn from the TOEFL task formats.
          </p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {practiceSections.map(({ skill, title, description, href, icon: Icon, color }) => (
              <Link className={`group rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg ${sectionHoverClass(color)}`} href={href} key={skill}>
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${sectionIconClass(color)}`}>
                  <Icon size={21} />
                </span>
                <h3 className={`mt-4 font-bold text-slate-900 ${sectionTitleClass(color)}`}>{title}</h3>
                <p className="mt-1.5 min-h-12 text-sm leading-5 text-slate-600">{description}</p>
                <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">{sectionCounts[skill]} mock {sectionCounts[skill] === 1 ? "section" : "sections"}</span>
                  <span className={`inline-flex items-center gap-1 font-bold ${sectionActionClass(color)}`}>
                    Start <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#f3f8ff] px-5 py-12 sm:py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:p-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">Keep building your skills</span>
            <h2 className="mt-3 text-xl font-extrabold text-[#08264a] sm:text-2xl">Make every practice session count</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Review vocabulary, revisit challenging questions, or continue with a focused practice section.</p>
          </div>
          <Link className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#062349] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-900" href="/practice">
            Explore practice <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </main>
  );
}

function StatCard({ value, label, accent }: { value: string | number; label: string; accent: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
      <p className={`text-2xl font-extrabold ${accent}`}>{value}</p>
      <p className="mt-0.5 text-xs text-slate-400">{label}</p>
    </div>
  );
}

function ExamStat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex min-w-20 items-center gap-2 rounded-lg bg-white/10 px-3 py-2">
      <span className="text-cyan-200">{icon}</span>
      <span>
        <span className="block text-sm font-bold">{value}</span>
        <span className="block text-[10px] text-white/70">{label}</span>
      </span>
    </div>
  );
}

function skillBadgeClass(skill: string) {
  switch (skill) {
    case "READING": return "bg-blue-50 text-blue-700";
    case "LISTENING": return "bg-teal-50 text-teal-700";
    case "WRITING": return "bg-amber-50 text-amber-700";
    default: return "bg-violet-50 text-violet-700";
  }
}

function sectionHoverClass(color: string) {
  switch (color) {
    case "blue": return "hover:border-blue-200";
    case "teal": return "hover:border-teal-200";
    case "amber": return "hover:border-amber-200";
    default: return "hover:border-violet-200";
  }
}

function sectionIconClass(color: string) {
  switch (color) {
    case "blue": return "bg-blue-50 text-blue-600";
    case "teal": return "bg-teal-50 text-teal-600";
    case "amber": return "bg-amber-50 text-amber-600";
    default: return "bg-violet-50 text-violet-600";
  }
}

function sectionTitleClass(color: string) {
  switch (color) {
    case "blue": return "group-hover:text-blue-600";
    case "teal": return "group-hover:text-teal-600";
    case "amber": return "group-hover:text-amber-600";
    default: return "group-hover:text-violet-600";
  }
}

function sectionActionClass(color: string) {
  switch (color) {
    case "blue": return "text-blue-600";
    case "teal": return "text-teal-600";
    case "amber": return "text-amber-600";
    default: return "text-violet-600";
  }
}
