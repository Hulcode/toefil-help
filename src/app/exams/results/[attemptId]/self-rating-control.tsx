"use client";

import { useState } from "react";
import { saveExamSelfRatingAction } from "@/actions/exams/exam-actions";

const ratings = [
  { value: 0, label: "Not yet" },
  { value: 1, label: "Limited" },
  { value: 2, label: "Developing" },
  { value: 3, label: "Strong" },
  { value: 4, label: "Excellent" },
] as const;

export default function SelfRatingControl({
  attemptId,
  questionId,
  initialRating,
}: {
  attemptId: string;
  questionId: string;
  initialRating: number | null;
}) {
  const [rating, setRating] = useState(initialRating);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function saveRating(value: number) {
    if (saving || value === rating) return;
    setSaving(true);
    setError("");
    try {
      await saveExamSelfRatingAction(attemptId, questionId, value);
      setRating(value);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your self-rating. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
      <p className="text-sm font-semibold text-slate-800">Your self-rating · 0–4</p>
      <p className="mt-1 text-xs leading-5 text-slate-600">
        Compare your response with the sample and review points. This is for your own practice, not an official score.
      </p>
      <div aria-label="Rate your response from 0 to 4" className="mt-3 flex flex-wrap gap-2" role="group">
        {ratings.map((item) => (
          <button
            aria-pressed={rating === item.value}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
              rating === item.value
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
            }`}
            disabled={saving}
            key={item.value}
            onClick={() => void saveRating(item.value)}
            title={item.label}
            type="button"
          >
            {item.value} · {item.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 text-xs text-slate-600">
        {saving ? "Saving rating..." : rating === null ? "Choose a rating to save it." : `Saved: ${rating} / 4`}
      </p>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
