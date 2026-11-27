"use client";

type PracticeSetPickerProps = {
  skill: "Writing" | "Speaking";
  counts: number[];
  activeSetIndex: number | null;
  disabled?: boolean;
  onSelect: (index: number) => void;
};

export default function PracticeSetPicker({
  skill,
  counts,
  activeSetIndex,
  disabled = false,
  onSelect,
}: PracticeSetPickerProps) {
  if (!counts.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
        No {skill.toLowerCase()} practice sets are available yet.
      </p>
    );
  }

  return (
    <section aria-label={`Choose a ${skill.toLowerCase()} practice set`} className="grid gap-4 sm:grid-cols-2">
      {counts.map((questionCount, index) => {
        const selected = activeSetIndex === index;
        return (
          <button
            aria-pressed={selected}
            className={`rounded-2xl border p-5 text-left shadow-sm transition ${
              selected
                ? "border-blue-300 bg-blue-50 ring-2 ring-blue-100"
                : "border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/40"
            } disabled:cursor-not-allowed disabled:opacity-60`}
            disabled={disabled}
            key={`${skill}-${index}`}
            onClick={() => onSelect(index)}
            type="button"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
                {skill} practice
              </span>
              <span className="text-xs font-semibold text-slate-500">Set {index + 1}</span>
            </div>
            <span className="mt-4 block text-lg font-bold text-slate-900">
              {skill} practice set {index + 1}
            </span>
            <span className="mt-1 block text-sm text-slate-600">
              {questionCount} {questionCount === 1 ? "question" : "questions"}
              {questionCount < 25 ? " · final set" : ""}
            </span>
            <span className="mt-4 inline-flex h-9 items-center rounded-lg bg-blue-600 px-3 text-sm font-bold text-white">
              {selected ? "Selected" : "Open this set"}
            </span>
          </button>
        );
      })}
    </section>
  );
}
