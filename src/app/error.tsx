"use client";

import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Page rendering failed", error);
  }, [error]);

  const digest = error && typeof error === "object" && "digest" in error &&
    typeof error.digest === "string"
    ? error.digest
    : null;

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-5 py-12 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-700">Unable to load this page</p>
      <h1 className="mt-3 text-2xl font-extrabold text-[#08264a]">Something went wrong</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Your data was not replaced with empty results. Check your connection and try again.
      </p>
      {digest && <p className="mt-2 text-xs text-slate-500">Error reference: {digest}</p>}
      <button
        className="mt-6 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        onClick={() => retry()}
        type="button"
      >
        Try again
      </button>
    </main>
  );
}
