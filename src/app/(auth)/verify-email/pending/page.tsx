import Link from "next/link";
import { resendVerificationEmailAction } from "@/actions/auth/auth-actions";

export default async function VerificationPendingPage({
  searchParams,
}: {
  searchParams: Promise<{ delivery?: string }>;
}) {
  const { delivery } = await searchParams;
  const failed = delivery === "failed";
  const unavailable = delivery === "unavailable";
  const verified = delivery === "required";

  return (
    <main className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-blue-950/5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Account access</p>
      <h1 className="mt-2 text-2xl font-extrabold text-[#08264a]">Verify your email</h1>
      <p className={`mt-3 rounded-xl p-3 text-sm leading-6 ${failed || unavailable ? "bg-red-50 text-red-800" : "bg-blue-50 text-blue-900"}`}>
        {failed
          ? "We could not deliver the verification email. Check the email-provider configuration or try again."
          : unavailable
            ? "We cannot access the account database right now. Please try again shortly."
            : verified
            ? "Email verification is required before you can sign in. Request a fresh link below."
            : "If this email belongs to an unverified account, a verification link will be sent. Check your inbox and spam folder."}
      </p>
      <form action={resendVerificationEmailAction} className="mt-5 space-y-3">
        <label className="block text-sm font-semibold text-slate-700">
          Email
          <input
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            name="email"
            required
            type="email"
          />
        </label>
        <button className="h-11 w-full rounded-lg bg-blue-600 font-bold text-white hover:bg-blue-700" type="submit">
          Send verification link
        </button>
      </form>
      <Link className="mt-4 block text-sm font-semibold text-blue-700 hover:text-blue-900" href="/login">
        Back to sign in
      </Link>
    </main>
  );
}
