import type { ReactNode } from "react";
import { Bookmark } from "lucide-react";

export type InlinePassageBlank = {
  number: number;
  prefix?: string;
  value: string;
  answerLength?: number | null;
  displayLength?: number;
  disabled: boolean;
  appearance?: "practice" | "inactive" | "exam";
  inputId?: string;
  questionIndex?: number;
  markedForReview?: boolean;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onToggleReview?: () => void;
};

export default function InlinePassageBlanks({
  content,
  blanks,
}: {
  content: string;
  blanks: InlinePassageBlank[];
}) {
  const blanksByNumber = new Map(blanks.map((blank) => [blank.number, blank]));
  const pattern = /(\[(\d+)\]\s*)([A-Za-z]+)(_{2,})/g;
  const elements: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(content)) !== null) {
    elements.push(content.slice(lastIndex, match.index));
    const number = Number(match[2]);
    const blank = blanksByNumber.get(number);
    if (!blank) {
      elements.push(match[0]);
    } else {
      const prefix = blank.prefix ?? match[3];
      const answerLength = blank.answerLength ?? undefined;
      const displayLength = Math.max(1, blank.displayLength ?? answerLength ?? match[4].length);
      const appearance = blank.appearance ?? "practice";
      const maxLength = appearance === "exam" ? answerLength ?? match[4].length : answerLength;
      const inputClassName = appearance === "inactive"
        ? "border-transparent bg-blue-50/60 text-slate-600"
        : "border-blue-300 bg-white text-slate-900";

      elements.push(
        <span className="inline-flex items-baseline gap-1 align-baseline" key={`blank-${key++}`}>
          <span className="font-semibold text-blue-800">{match[1]}{prefix}</span>
          <input
            aria-label={`Missing letters for blank ${number}`}
            className={`inline-block rounded border px-1 py-0.5 text-center outline-none transition focus:ring-2 focus:ring-blue-200 ${
              appearance === "exam" ? "border-blue-300 bg-white text-slate-900 disabled:bg-slate-100" : inputClassName
            }`}
            disabled={blank.disabled}
            id={blank.inputId}
            maxLength={maxLength}
            onChange={(event) => blank.onChange(event.currentTarget.value)}
            onFocus={blank.onFocus}
            placeholder={"_".repeat(displayLength)}
            style={{ width: `${Math.min(Math.max(displayLength + 1, 4), 12)}ch` }}
            type="text"
            value={blank.value}
          />
          {blank.onToggleReview && blank.questionIndex !== undefined && (
            <button
              aria-label={blank.markedForReview
                ? `Unmark question ${blank.questionIndex} for review`
                : `Mark question ${blank.questionIndex} for review`}
              aria-pressed={Boolean(blank.markedForReview)}
              className={`inline-flex h-6 w-6 items-center justify-center rounded border ${
                blank.markedForReview
                  ? "border-amber-500 bg-amber-50 text-amber-800"
                  : "border-transparent text-slate-400 hover:border-slate-300"
              }`}
              onClick={blank.onToggleReview}
              title={blank.markedForReview ? "Marked for review" : "Mark for review"}
              type="button"
            >
              <Bookmark aria-hidden="true" size={13} />
            </button>
          )}
        </span>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  elements.push(content.slice(lastIndex));
  return elements;
}
