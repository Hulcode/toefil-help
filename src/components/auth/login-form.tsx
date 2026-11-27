"use client";

import { useActionState } from "react";
import { loginAction, type LoginActionState } from "@/actions/auth/auth-actions";

const initialState: LoginActionState = { status: null, message: "" };

export default function LoginForm({
  verified,
  verificationRequired,
}: {
  verified: boolean;
  verificationRequired: boolean;
}) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-blue-950/5 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Continue your preparation</p>
      <h1 className="text-2xl font-extrabold text-[#08264a]">Welcome back</h1>
      {verified && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Email verified. You can now sign in.</p>}
      {verificationRequired && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Verify your email before signing in. <a className="font-bold underline" href="/verify-email/pending">Request a new link</a>.</p>}
      {state.message && (
        <p aria-live="polite" className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">
          {state.message}
        </p>
      )}
      <label className="block text-sm font-semibold text-slate-700">Email
        <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="email" type="email" required />
      </label>
      <label className="block text-sm font-semibold text-slate-700">Password
        <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="password" type="password" required />
      </label>
      <button className="h-11 w-full rounded-lg bg-blue-600 font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={isPending} type="submit">
        {isPending ? "Signing in..." : "Log in"}
      </button>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <a className="font-semibold text-blue-700 hover:text-blue-800" href="/register">Create account</a>
        <a className="text-slate-500 hover:text-slate-700" href="/forgot-password">Forgot password?</a>
      </div>
    </form>
  );
}
