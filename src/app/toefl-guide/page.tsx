import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "TOEFL System Guide | Toafl Help",
  description: "Read the TOEFL system explanation document included with Toafl Help.",
};

export default function ToeflGuidePage() {
  return (
    <main className="min-h-screen bg-[#f3f7fc] px-5 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link className="text-sm font-semibold text-blue-700 hover:text-blue-900" href="/">
          ← Back to Toafl Help
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">TOEFL resources</p>
            <h1 className="mt-2 text-3xl font-extrabold text-[#08264a]">TOEFL system guide</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Read the included explanation of the TOEFL system below, or open and download the PDF.
            </p>
          </div>
          <Link
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700"
            download="toefl.pdf"
            href="/toefl.pdf"
          >
            Download PDF
          </Link>
        </div>

        <section aria-label="TOEFL system guide PDF" className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <iframe
            className="h-[75vh] min-h-[480px] w-full"
            src="/toefl.pdf"
            title="TOEFL system explanation PDF"
          />
        </section>

        <p className="mt-3 text-sm text-slate-600">
          If the document does not display in your browser,{" "}
          <a className="font-semibold text-blue-700 underline hover:text-blue-900" href="/toefl.pdf" rel="noreferrer" target="_blank">
            open the PDF in a new tab
          </a>
          .
        </p>
      </div>
    </main>
  );
}
