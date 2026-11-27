import { redirect } from "next/navigation";
import StudentNavigation from "@/components/layout/student-navigation";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function PracticeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "ADMIN") redirect("/admin/dashboard");

  return (
    <div className="min-h-screen bg-[#f3f7fc]">
      <StudentNavigation active="practice" />
      {children}
    </div>
  );
}
