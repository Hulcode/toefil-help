import { redirect } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  GraduationCap,
  LayoutDashboard,
  CircleHelp,
  ClipboardCheck,
  Settings,
  Users,
  Volume2,
} from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { clearSession } from "@/lib/auth/session";

async function logout() {
  "use server";
  await clearSession();
  redirect("/login");
}

export const dynamic = "force-dynamic";

const navigation = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/submissions", label: "Submissions", icon: ClipboardCheck },
  { href: "/admin/question-bank", label: "Question bank", icon: BookOpenCheck },
  { href: "/admin/exams", label: "Mock exams", icon: GraduationCap },
  { href: "/admin/quizzes", label: "Practice quizzes", icon: CircleHelp },
  { href: "/admin/vocabulary", label: "Vocabulary", icon: Volume2 },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/progression", label: "Progression", icon: Settings },
];

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/dashboard");

  return (
    <main className="min-h-screen bg-[#f3f7fc] text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/10 bg-[#062349] text-white lg:block">
        <div className="flex h-full flex-col">
          <Link href="/admin/dashboard" className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-500 text-[#062349] shadow-sm">
              <GraduationCap size={21} />
            </span>
            <div>
              <p className="font-bold leading-none">Toafl<span className="text-cyan-300">Help</span></p>
              <p className="mt-1 text-xs text-slate-400">Admin workspace</p>
            </div>
          </Link>
          <nav className="flex-1 space-y-1 px-3 py-5">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-white/10 p-4">
            <form action={logout}>
              <button className="flex w-full items-center justify-center rounded-xl border border-white/20 px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10" type="submit">
                Log out
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/10 bg-[#062349] px-5 text-white backdrop-blur lg:px-8">
          <Link href="/admin/dashboard" className="font-bold lg:hidden">Toafl<span className="text-cyan-300">Help</span></Link>
          <nav className="hidden items-center gap-1 lg:flex">
            <span className="text-sm text-slate-300">Administrator workspace</span>
          </nav>
          <form action={logout} className="lg:hidden">
            <button className="rounded-lg border border-white/20 px-3 py-2 text-sm text-slate-200" type="submit">Log out</button>
          </form>
        </header>
        <div className="border-b border-white/10 bg-[#062349] px-4 py-2 lg:hidden">
          <nav className="flex gap-2 overflow-x-auto">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mx-auto max-w-[1440px] px-5 py-7 lg:px-8 lg:py-9">{children}</div>
      </div>
    </main>
  );
}
