import { verifyEmailAction } from "@/actions/auth/auth-actions";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;
  if (!token) {
    return (
      <main className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-950/5">
        <h1 className="text-2xl font-extrabold text-[#08264a]">Invalid verification link</h1>
      </main>
    );
  }
  return (
    <main className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg shadow-blue-950/5">
      <form action={async () => { "use server"; await verifyEmailAction(token); }}>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Account access</p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#08264a]">Verify email</h1>
        <button className="mt-5 h-11 rounded-lg bg-blue-600 px-5 font-bold text-white transition-colors hover:bg-blue-700" type="submit">Verify my account</button>
      </form>
    </main>
  );
}
