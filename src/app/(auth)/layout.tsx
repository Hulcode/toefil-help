import Link from "next/link";
import { GraduationCap } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-[#f3f7fc]">
      <header className="bg-[#062349] px-5 py-3.5 text-white">
        <div className="mx-auto max-w-6xl">
          <Link className="inline-flex items-center gap-2.5" href="/">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-500 text-[#062349]">
              <GraduationCap size={20} />
            </span>
            <span className="font-extrabold tracking-tight">
              Toafl<span className="text-cyan-300">Help</span>
            </span>
          </Link>
        </div>
      </header>
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-5 py-10">{children}</div>
    </div>
  );
}
