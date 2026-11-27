import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown, GraduationCap, LogOut } from "lucide-react";
import { clearSession } from "@/lib/auth/session";

type ActivePage = "dashboard" | "exams" | "practice" | "guide";

export default function StudentNavigation({ active }: { active: ActivePage }) {
  async function logout() {
    "use server";
    await clearSession();
    redirect("/login");
  }

  const links: Array<{ href: string; label: string; page: ActivePage }> = [
    { href: "/dashboard", label: "Home", page: "dashboard" },
    { href: "/exams", label: "Full Test", page: "exams" },
    { href: "/toefl-guide", label: "TOEFL Guide", page: "guide" },
  ];
  const practiceLinks = [
    { href: "/practice", label: "Practice Center" },
    { href: "/practice/reading", label: "Reading" },
    { href: "/practice/listening", label: "Listening" },
    { href: "/practice/history", label: "Practice history" },
    { href: "/practice/speaking", label: "Speaking" },
    { href: "/practice/writing", label: "Writing" },
    { href: "/practice/feedback", label: "My feedback" },
    { href: "/practice/quizzes", label: "Quizzes" },
    { href: "/practice/vocabulary", label: "Vocabulary" },
    { href: "/practice/mistakes", label: "Mistake notebook" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#062349] text-white shadow-sm">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link className="flex shrink-0 items-center gap-2.5" href="/dashboard">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-500 text-[#062349]">
            <GraduationCap size={20} />
          </span>
          <span className="text-sm font-extrabold tracking-tight sm:text-base">
            Toafl<span className="text-cyan-300">Help</span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.18em] text-slate-400">Practice tests</span>
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-2 text-xs font-medium sm:gap-6 sm:text-sm">
          {links.map(({ href, label, page }) => (
            <Link
              aria-current={active === page ? "page" : undefined}
              className={`rounded-md px-2 py-2 transition-colors sm:px-0 ${
                active === page ? "text-cyan-300" : "text-slate-300 hover:text-white"
              }`}
              href={href}
              key={page}
            >
              {label}
            </Link>
          ))}
          <details className="group relative">
            <summary
              className={`flex list-none cursor-pointer items-center gap-1 rounded-md px-2 py-2 transition-colors [&::-webkit-details-marker]:hidden sm:px-0 ${
                active === "practice" ? "text-cyan-300" : "text-slate-300 hover:text-white"
              }`}
            >
              Practice
              <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={14} />
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
              {practiceLinks.map(({ href, label }, index) => (
                <Link
                  className={`block rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-blue-50 hover:text-blue-800 ${
                    index === 1 || index === 5 ? "mt-1 border-t border-slate-100 pt-3" : ""
                  }`}
                  href={href}
                  key={href}
                >
                  {label}
                </Link>
              ))}
            </div>
          </details>
          <form action={logout} className="ml-1 sm:ml-2">
            <button className="flex items-center gap-1.5 rounded-lg border border-white/20 px-2.5 py-2 text-xs text-slate-200 transition-colors hover:bg-white/10 hover:text-white sm:px-3 sm:text-sm" type="submit">
              <LogOut aria-hidden="true" size={15} />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
