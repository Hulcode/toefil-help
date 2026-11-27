"use client";

import { useState } from "react";
import { savePracticeSelfRatingAction } from "@/actions/practice/practice-actions";
import { PRACTICE_SCORE_ANCHORS } from "@/services/scoring/practice-rubric";

export default function PracticeSelfRating({
  skill,
  submissionId,
  initialRating,
}: {
  skill: "SPEAKING" | "WRITING";
  submissionId: string;
  initialRating: number | null;
}) {
  const [rating, setRating] = useState(initialRating);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveRating(score: number) {
    if (saving || score === rating) return;
    setSaving(true);
    setError("");
    try {
      await savePracticeSelfRatingAction(skill, submissionId, score);
      setRating(score);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your self-rating. Try again.");
    } finally {
      setSaving(false);
    }
  }

  const selectedAnchor = PRACTICE_SCORE_ANCHORS.find((anchor) => anchor.score === rating);

  return (
    <fieldset className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
      <legend className="px-1 text-sm font-bold text-slate-900">Your self-mark · unofficial</legend>
      <p className="mt-1 text-sm leading-6 text-slate-600">
        Compare your response with the model answer and choose a score from 0 to 4. This does not change your instructor&apos;s score.
      </p>
      <div className="mt-3 grid grid-cols-5 gap-2">
        {PRACTICE_SCORE_ANCHORS.map((anchor) => {
          const selected = rating === anchor.score;
          return (
            <button
              aria-label={`${anchor.score} out of 4: ${anchor.label}. ${anchor.description}`}
              aria-pressed={selected}
              className={`min-h-16 rounded-lg border px-1 py-2 text-center transition disabled:cursor-wait disabled:opacity-60 ${
                selected
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50"
              }`}
              disabled={saving}
              key={anchor.score}
              onClick={() => void saveRating(anchor.score)}
              type="button"
            >
              <span className="block text-lg font-extrabold">{anchor.score}</span>
              <span className="block text-[10px] font-semibold leading-3">{anchor.label}</span>
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className={`mt-2 text-xs ${error ? "text-red-700" : "text-slate-600"}`}>
        {error || (saving
          ? "Saving your self-mark…"
          : selectedAnchor
            ? `Saved: ${rating}/4 · ${selectedAnchor.label}`
            : "No self-mark saved yet.")}
      </p>
    </fieldset>
  );
}
