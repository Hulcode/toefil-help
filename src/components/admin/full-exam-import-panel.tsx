"use client";

import { useActionState, useState } from "react";
import { importFullExamAction } from "@/actions/admin/full-exam-import-action";
import {
  buildFullExamGenerationPrompt,
  CEFR_TARGETS,
  DEFAULT_CEFR_TARGET,
  type CEFRTarget,
} from "@/services/exams/full-exam-generation-prompt";

const initialImportState: { status: "error" | "success" | null; message: string } = {
  status: null,
  message: "",
};

export function FullExamImportPanel() {
  const [title, setTitle] = useState("TOEFL Practice Exam");
  const [targetCEFR, setTargetCEFR] = useState<CEFRTarget>(DEFAULT_CEFR_TARGET);
  const [copyMessage, setCopyMessage] = useState("");
  const [practiceOnlyImport, setPracticeOnlyImport] = useState(false);
  const [importState, formAction, isImporting] = useActionState(importFullExamAction, initialImportState);
  const prompt = title.trim() ? buildFullExamGenerationPrompt(title, targetCEFR) : "";

  async function copyPrompt() {
    if (!prompt) {
      setCopyMessage("Enter an exam title before copying the prompt.");
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setCopyMessage("Clipboard access is unavailable. Select and copy the prompt preview.");
      return;
    }

    try {
      await navigator.clipboard.writeText(prompt);
      setCopyMessage("Prompt copied. Paste it into your AI tool, then upload its complete JSON response or paste it below.");
    } catch {
      setCopyMessage("Could not copy the prompt. Select and copy the preview instead.");
    }
  }

  return (
    <section aria-labelledby="full-exam-import-title" className="space-y-5 rounded-2xl border border-blue-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Full exam content import</p>
        <h2 className="mt-1 text-xl font-bold" id="full-exam-import-title">AI prompt + full exam JSON import</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Import a complete four-section exam as a draft, or use the option below to add its questions to skill practice only.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 sm:items-end lg:grid-cols-[minmax(0,1fr)_300px_auto]">
        <label className="grid gap-1 text-sm font-medium">
          Exam title for the AI prompt
          <input
            className="h-10 rounded-md border px-3"
            maxLength={160}
            onChange={(event) => setTitle(event.currentTarget.value)}
            value={title}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Target CEFR range
          <select
            className="h-10 rounded-md border px-3"
            onChange={(event) => {
              const selected = event.currentTarget.value;
              const target = CEFR_TARGETS.find(({ value }) => value === selected);
              if (target) setTargetCEFR(target.value);
            }}
            value={targetCEFR}
          >
            {CEFR_TARGETS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
          <span className="text-xs font-normal text-muted-foreground">
            Sets language complexity; question difficulty remains mixed within this range.
          </span>
        </label>
        <button className="h-10 rounded-md bg-primary px-4 text-primary-foreground lg:mb-6" onClick={copyPrompt} type="button">
          Copy full-exam AI prompt
        </button>
      </div>
      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{copyMessage}</p>
      <details>
        <summary className="cursor-pointer text-sm font-medium">Preview the prompt</summary>
        <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-xs leading-5">
          {prompt || "Enter an exam title to preview the prompt."}
        </pre>
      </details>
      <div className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-950">
        The selected CEFR range calibrates vocabulary, grammar, passage complexity, and inference demand. The browser reads listening transcripts aloud; no AI-generated audio links are needed. Speaking and writing sample answers appear for self-review, not grading.
      </div>
      <form action={formAction} className="space-y-3 border-t pt-5">
        <label className="grid gap-2 text-sm font-medium">
          Upload the AI&apos;s complete exam JSON file
          <input
            accept=".json,application/json"
            className="w-full rounded-md border p-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-semibold file:text-blue-800"
            name="jsonFile"
            type="file"
          />
        </label>
        <p className="text-xs text-muted-foreground">JSON files up to 4 MB. Or expand the paste option if you prefer.</p>
        <details>
          <summary className="cursor-pointer text-sm font-medium">Or paste JSON instead</summary>
          <label className="mt-3 grid gap-1 text-sm font-medium">
            Paste the complete exam JSON
            <textarea
              className="min-h-40 max-h-72 w-full rounded-md border px-3 py-2 font-mono text-xs leading-5"
              name="json"
              placeholder='{"title":"TOEFL Practice Exam","readingPassages":[...],"listeningScripts":[...],"sections":[...]}'
            />
          </label>
        </details>
        <label className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
          <input
            className="mt-1 h-4 w-4 shrink-0 accent-blue-700"
            checked={practiceOnlyImport}
            name="practiceOnlyImport"
            onChange={(event) => setPracticeOnlyImport(event.currentTarget.checked)}
            type="checkbox"
            value="true"
          />
          <span>
            <strong className="block text-blue-950">Add these questions to section practice only</strong>
            <span className="mt-1 block leading-5 text-blue-900">
              Adds practice-only questions to the matching Reading, Listening, Writing, and Speaking areas, with their passages and transcripts. Repeated questions already in your bank are skipped. No mock exam is created, and these questions are not shared with full-exam quizzes.
            </span>
          </span>
        </label>
        <p className="text-xs leading-5 text-muted-foreground">
          The import validates all four section counts, required task types, answer keys, sample responses, and passage/transcript references before saving.
        </p>
        {importState.message && (
          <p
            aria-live="polite"
            className={importState.status === "error" ? "text-sm font-medium text-red-700" : "text-sm font-medium text-green-700"}
            role={importState.status === "error" ? "alert" : "status"}
          >
            {importState.message}
          </p>
        )}
        <button className="h-10 rounded-md bg-blue-700 px-5 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={isImporting} type="submit">
          {isImporting
            ? "Validating and importing..."
            : practiceOnlyImport
              ? "Validate and add to skill practice only"
              : "Validate and create full draft exam"}
        </button>
      </form>
    </section>
  );
}
