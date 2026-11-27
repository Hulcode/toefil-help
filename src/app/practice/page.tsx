import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Brain, CircleHelp, ClipboardCheck, Headphones, Languages, Mic2, PenLine } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PracticePageHeader from "@/components/layout/practice-page-header";
import { isQuizletFlashcardsEmbed } from "@/services/practice/quizlet-embed";

export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const [reading, listening, dueCards, mistakes, quizletActivities] = await Promise.all([
    prisma.question.count({ where: { skill: "READING" } }),
    prisma.question.count({ where: { skill: "LISTENING" } }),
    prisma.flashcard.count({ where: { userId: session.sub, dueAt: { lte: new Date() } } }),
    prisma.mistakeRecord.count({ where: { userId: session.sub, understood: false } }),
    prisma.practiceQuiz.findMany({ where: { published: true }, select: { embedUrl: true } }),
  ]);
  const quizzes = quizletActivities.filter(({ embedUrl }) => !isQuizletFlashcardsEmbed(embedUrl)).length;
  const quizletFlashcardSets = quizletActivities.filter(({ embedUrl }) => isQuizletFlashcardsEmbed(embedUrl)).length;

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:py-10">
      <PracticePageHeader
        eyebrow="Your study space"
        title="Practice Center"
        description="Build your TOEFL skills with focused practice, review vocabulary, and revisit questions that challenged you."
      />
      <section aria-label="Available practice activities" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <PracticeCard href="/practice/reading" icon={<BookOpen size={21} />} title="Reading" detail={`${reading} questions across passage sets and levels`} color="blue" />
        <PracticeCard href="/practice/listening" icon={<Headphones size={21} />} title="Listening" detail={`${listening} questions across recording sets and levels`} color="teal" />
        <PracticeCard href="/practice/writing" icon={<PenLine size={21} />} title="Writing" detail="Write and review your own response" color="amber" />
        <PracticeCard href="/practice/speaking" icon={<Mic2 size={21} />} title="Speaking" detail="Save recordings and request instructor feedback" color="violet" />
        <PracticeCard href="/practice/quizzes" icon={<CircleHelp size={21} />} title="Quizzes" detail={`${quizzes} interactive quizzes`} color="teal" />
        <PracticeCard href="/practice/feedback" icon={<ClipboardCheck size={21} />} title="My feedback" detail="View your submitted responses and instructor reviews" color="blue" />
        <PracticeCard href="/practice/vocabulary" icon={<Languages size={21} />} title="Vocabulary" detail={`${dueCards} cards due · ${quizletFlashcardSets} Quizlet sets`} color="blue" />
        <PracticeCard href="/practice/mistakes" icon={<Brain size={21} />} title="Mistake notebook" detail={`${mistakes} concepts to review`} color="teal" />
      </section>
    </main>
  );
}

function PracticeCard({
  href,
  icon,
  title,
  detail,
  color,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  detail: string;
  color: "blue" | "teal" | "amber" | "violet";
}) {
  const iconColors = {
    blue: "bg-blue-50 text-blue-600",
    teal: "bg-teal-50 text-teal-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return (
    <Link className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg" href={href}>
      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconColors[color]}`}>{icon}</span>
      <h2 className="mt-4 font-bold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">{detail}</p>
      <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-blue-600">
        Open practice <ArrowRight className="transition-transform group-hover:translate-x-0.5" size={15} />
      </span>
    </Link>
  );
}
