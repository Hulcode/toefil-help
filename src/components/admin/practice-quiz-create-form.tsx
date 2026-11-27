"use client";

import { useActionState } from "react";
import { createPracticeQuizAction } from "@/actions/admin/practice-quiz-actions";

const initialState: { status: "error" | "success" | null; message: string } = {
  status: null,
  message: "",
};

export function PracticeQuizCreateForm() {
  const [state, formAction, isPending] = useActionState(createPracticeQuizAction, initialState);

  return (
    <form action={formAction} className="grid gap-3 rounded-xl border p-5">
      <label className="grid gap-1 text-sm font-medium">
        Activity title
        <input className="h-10 rounded-md border px-3" maxLength={120} name="title" placeholder="IELTS vocabulary flashcards" required />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Description
        <textarea className="min-h-20 rounded-md border p-3" maxLength={1000} name="description" placeholder="Optional instructions for students" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Quizlet embed URL or iframe code
        <textarea className="min-h-24 rounded-md border p-3 font-mono text-xs" name="embedInput" placeholder="Paste Quizlet's iframe code or its https://quizlet.com/.../embed URL" required />
      </label>
      <p className="text-xs text-muted-foreground">
        For vocabulary flashcards, paste a Quizlet URL ending in /flashcards/embed. Match and other activity links appear in Practice Quizzes. New activities are published immediately.
      </p>
      {state.message && (
        <p
          aria-live="polite"
          className={state.status === "error" ? "text-sm font-medium text-red-700" : "text-sm font-medium text-green-700"}
          role={state.status === "error" ? "alert" : "status"}
        >
          {state.message}
        </p>
      )}
      <button
        className="h-10 justify-self-start rounded-md bg-primary px-4 text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Adding activity..." : "Add and publish activity"}
      </button>
    </form>
  );
}
