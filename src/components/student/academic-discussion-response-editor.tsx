"use client";

import { parseAcademicDiscussion } from "@/services/practice/academic-discussion-content";

const MAX_RESPONSE_LENGTH = 20_000;

export default function AcademicDiscussionResponseEditor({
  id,
  prompt,
  instructions,
  value,
  onChange,
  titleId,
  ariaLabel = "Your response to the academic discussion",
  disabled = false,
  required = false,
}: {
  id: string;
  prompt: string;
  instructions?: string | null;
  value: string;
  onChange: (value: string) => void;
  titleId?: string;
  ariaLabel?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const { professorPrompt, studentComments } = parseAcademicDiscussion(prompt);
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <section aria-label="Academic Discussion task" className="mt-4 space-y-4">
      <header className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Academic Discussion</p>
        <h2 className="mt-1 text-lg font-bold text-slate-900" id={titleId ?? `${id}-title`}>
          Join the discussion
        </h2>
        {instructions && <p className="mt-2 text-sm leading-6 text-slate-600">{instructions}</p>}
      </header>

      <article className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Professor&apos;s question</p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{professorPrompt}</p>
      </article>

      {studentComments.length > 0 && (
        <section aria-label="Student responses" className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800">Student responses</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {studentComments.map((comment, index) => (
              <li className="rounded-xl border border-blue-100 bg-blue-50/60 p-4" key={`${comment.speaker}-${index}`}>
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{comment.text}</p>
                <p className="mt-3 text-xs font-bold text-blue-800">{comment.speaker}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <label className="block p-4 sm:p-5" htmlFor={id}>
          <span className="block font-bold text-slate-900">Your response</span>
          <textarea
            aria-label={ariaLabel}
            className="mt-3 min-h-48 w-full resize-y rounded-lg border border-slate-200 p-3 text-sm leading-6 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            disabled={disabled}
            id={id}
            maxLength={MAX_RESPONSE_LENGTH}
            onChange={(event) => onChange(event.target.value)}
            placeholder="Write a contribution to the discussion..."
            required={required}
            value={value}
          />
          <span aria-live="polite" className="mt-1 block text-right text-xs text-slate-500">
            {wordCount} words
          </span>
        </label>
      </section>
    </section>
  );
}
