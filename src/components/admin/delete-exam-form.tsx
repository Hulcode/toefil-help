"use client";

import { deleteExamAction } from "@/actions/exams/exam-actions";

export function DeleteExamForm({
  examId,
  title,
  attemptCount,
}: {
  examId: string;
  title: string;
  attemptCount: number;
}) {
  function confirmDeletion(event: React.FormEvent<HTMLFormElement>) {
    const historyWarning = attemptCount > 0
      ? ` This will permanently delete ${attemptCount} student attempt${attemptCount === 1 ? "" : "s"}, including saved answers, results, responses, and exam XP.`
      : "";
    const message = `Permanently delete "${title}"?${historyWarning} Questions will remain in the question bank. This cannot be undone.`;
    if (!window.confirm(message)) event.preventDefault();
  }

  return (
    <form action={deleteExamAction} onSubmit={confirmDeletion}>
      <input name="examId" type="hidden" value={examId} />
      <button
        className="h-9 rounded-md border border-red-300 px-4 text-red-700 hover:bg-red-50"
        type="submit"
      >
        Delete exam
      </button>
    </form>
  );
}
