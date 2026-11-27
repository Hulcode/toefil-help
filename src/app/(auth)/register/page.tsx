import { registerAction } from "@/actions/auth/auth-actions";

export default function RegisterPage() {
  return (
    <main className="flex w-full max-w-md items-center px-1">
      <form action={registerAction} className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-blue-950/5 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Get started</p>
        <h1 className="text-2xl font-extrabold text-[#08264a]">Create account</h1>
        <label className="block text-sm font-semibold text-slate-700">Name
          <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="name" required minLength={2} />
        </label>
        <label className="block text-sm font-semibold text-slate-700">Email
          <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="email" type="email" required />
        </label>
        <label className="block text-sm font-semibold text-slate-700">Password
          <input className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" name="password" type="password" minLength={12} required />
        </label>
        <button className="h-11 w-full rounded-lg bg-blue-600 font-bold text-white transition-colors hover:bg-blue-700" type="submit">Create account</button>
        <a className="block text-sm font-semibold text-blue-700 hover:text-blue-800" href="/login">Already have an account?</a>
      </form>
    </main>
  );
}
