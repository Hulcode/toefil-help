import { forgotPasswordAction } from "@/actions/auth/auth-actions";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ delivery?: string }>;
}) {
  const { delivery } = await searchParams;
  return (
    <main className="flex w-full max-w-md items-center px-1">
      <form action={forgotPasswordAction} className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-blue-950/5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Account access</p>
        <h1 className="text-2xl font-extrabold text-[#08264a]">Reset password</h1>
        <p className="text-sm leading-6 text-slate-600">If an account exists, a password-reset link will be sent to its email.</p>
        {delivery === "sent" && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">If that account exists, check its inbox for a password-reset link.</p>}
        {delivery === "failed" && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">We could not deliver the reset email. Check the email-provider configuration and try again.</p>}
        {delivery === "unavailable" && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">We cannot access the account database right now. Please try again shortly.</p>}
        <label className="block text-sm font-semibold text-slate-700">Email
          <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="email" type="email" required />
        </label>
        <button className="h-11 w-full rounded-lg bg-blue-600 font-bold text-white transition-colors hover:bg-blue-700" type="submit">Continue</button>
      </form>
    </main>
  );
}
