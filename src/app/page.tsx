import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Brain,
  GraduationCap,
  Headphones,
  Languages,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { getSession } from "@/lib/auth/session";

export default async function Home() {
  const session = await getSession();
  if (session) redirect(session.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");

  return (
    <main className="min-h-screen bg-[#f8fafc] text-slate-950">
      <nav className="border-b border-white/10 bg-[#062349] px-5 py-3.5 text-white md:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-500 text-[#062349]">
              <GraduationCap size={20} />
            </span>
            <span>Toafl<span className="text-cyan-300">Help</span><span className="mt-0.5 hidden text-[9px] font-medium uppercase tracking-[0.18em] text-slate-400 sm:block">Practice tests</span></span>
          </Link>
          <div className="flex items-center gap-2">
            <Link className="whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white sm:px-4 sm:text-sm" href="/toefl-guide">
              TOEFL guide
            </Link>
            <a className="whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold text-slate-300 transition-colors hover:text-white sm:px-4 sm:text-sm" href="/login">
              Log in
            </a>
            <a className="whitespace-nowrap rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-[#062349] shadow-sm transition-colors hover:bg-cyan-300 sm:px-4 sm:text-sm" href="/register">
              Start learning
            </a>
          </div>
        </div>
      </nav>

      <section className="bg-[#062349] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-24 lg:pt-20">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200">
              <ShieldCheck size={14} /> Independent TOEFL iBT preparation
            </p>
            <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-tight md:text-6xl">
              Prepare for every <span className="text-cyan-300">TOEFL skill.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
              Follow structured practice, take independent mock exams, track your weak areas, and review sample responses for speaking and writing.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 font-bold text-[#062349] shadow-lg shadow-cyan-950/20 transition-colors hover:bg-cyan-300" href="/register">
                Create free account <ArrowRight size={18} />
              </a>
              <Link className="inline-flex h-12 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 font-bold text-white transition-colors hover:bg-white/10" href="/exams">
                View mock exams
              </Link>
            </div>
          </div>

          <div className="relative rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-xl shadow-black/10 sm:p-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#0a315a] to-[#0d4773] p-6 text-white">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-200">Today&apos;s learning plan</p>
                <span className="rounded-full bg-teal-300/15 px-3 py-1 text-xs font-bold text-teal-200">Adaptive</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <SkillCard icon={<BookOpen />} title="Reading" detail="Academic passage" />
                <SkillCard icon={<Headphones />} title="Listening" detail="Daily conversation" />
                <SkillCard icon={<AudioLines />} title="Speaking" detail="Recorded interview" />
                <SkillCard icon={<PenLine />} title="Writing" detail="Independent practice" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-3 md:px-8">
          <Feature icon={<Brain />} title="Personal progression" text="Unlock exams with configurable scores and practice requirements." />
          <Feature icon={<Languages />} title="Spaced vocabulary" text="Review words at the right interval with performance-based scheduling." />
          <Feature icon={<ShieldCheck />} title="Private and secure" text="Role-based access, protected submissions, and server-side authorization." />
        </div>
      </section>
    </main>
  );
}

function SkillCard({ icon, title, detail }: { icon: React.ReactNode; title: string; detail: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="mb-8 text-cyan-300 [&>svg]:h-5 [&>svg]:w-5">{icon}</div>
      <p className="font-bold">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{detail}</p>
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <article className="flex gap-4">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 [&>svg]:h-5 [&>svg]:w-5">{icon}</div>
      <div><h2 className="font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></div>
    </article>
  );
}
