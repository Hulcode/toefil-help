"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Check, RotateCcw } from "lucide-react";
import {
  saveWritingPracticeDraftAction,
  submitWritingPracticeSetAction,
} from "@/actions/practice/practice-actions";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";
import PracticeSetPicker from "./practice-set-picker";
import PracticeSelfRating from "./practice-self-rating";
import SentenceTileBuilder from "./sentence-tile-builder";
import EmailResponseEditor from "./email-response-editor";
import AcademicDiscussionResponseEditor from "./academic-discussion-response-editor";

type WritingQuestion = {
  id: string;
  prompt: string;
  instructions: string | null;
  questionType: string;
  emailTo?: string;
  emailSubject?: string;
  tiles: string[];
};

type WritingResult = {
  questionId: string;
  submissionId: string;
  selfRating: number | null;
  prompt: string;
  responseText: string | null;
  correctAnswer: string;
  explanation: string | null;
  answerGuidance: string | null;
  isExact: boolean | null;
};

type WritingDraft = { responseText: string; tileIndices: number[] };

const taskLabels: Record<string, string> = {
  BUILD_A_SENTENCE: "Build a sentence",
  WRITE_AN_EMAIL: "Write an email",
  ACADEMIC_DISCUSSION: "Academic discussion",
};

function WritingPracticeSet({
  questions,
  initialSessionId,
  initialResponses,
}: {
  questions: WritingQuestion[];
  initialSessionId: string;
  initialResponses: Record<string, WritingDraft>;
}) {
  const [practiceSessionId, setPracticeSessionId] = useState(initialSessionId);
  const [responses, setResponses] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(initialResponses).map(([id, draft]) => [id, draft.responseText])),
  );
  const [arrangedTiles, setArrangedTiles] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(Object.entries(initialResponses).map(([id, draft]) => [id, draft.tileIndices])),
  );
  const [results, setResults] = useState<WritingResult[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [draftError, setDraftError] = useState("");
  const [draftStatus, setDraftStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveRetry, setSaveRetry] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [, startTransition] = useTransition();

  const getSentence = useCallback((question: WritingQuestion) =>
    (arrangedTiles[question.id] ?? []).map((tileIndex) => question.tiles[tileIndex]).join(" "),
  [arrangedTiles]);

  const answeredCount = questions.filter((question) =>
    question.tiles.length > 0 ? (arrangedTiles[question.id]?.length ?? 0) > 0 : Boolean(responses[question.id]?.trim()),
  ).length;

  useEffect(() => {
    if (submitting || results || !dirty) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setDraftStatus("saving");
      setDraftError("");
      startTransition(async () => {
        try {
          await saveWritingPracticeDraftAction(
            practiceSessionId,
            questions.map((question) => ({
              questionId: question.id,
              responseText: question.tiles.length > 0 ? getSentence(question) : responses[question.id] ?? "",
              tileIndices: arrangedTiles[question.id] ?? [],
            })),
          );
          if (active) {
            setDraftStatus("saved");
            setDirty(false);
          }
        } catch (caught) {
          if (active) {
            setDraftStatus("error");
            setDraftError(caught instanceof Error ? caught.message : "Could not save your writing. Try again.");
          }
        }
      });
    }, 700);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [arrangedTiles, dirty, getSentence, practiceSessionId, questions, responses, results, saveRetry, startTransition, submitting]);

  async function submitSet() {
    if (submitting) return;
    if (answeredCount !== questions.length) {
      setError("Answer every question before submitting for instructor feedback.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const result = await submitWritingPracticeSetAction(
        practiceSessionId,
        questions.map((question) => ({
          questionId: question.id,
          responseText: question.tiles.length > 0 ? getSentence(question) : responses[question.id] ?? "",
          tileIndices: arrangedTiles[question.id] ?? [],
        })),
      );
      setResults(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit this practice set. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!questions.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
        No writing questions are available yet.
      </p>
    );
  }

  if (results) {
    const exactCount = results.filter((result) => result.isExact).length;
    const sentenceCount = results.filter((result) => result.isExact !== null).length;
    return (
      <section aria-label="Writing practice answers" className="space-y-5">
        <div className="rounded-2xl bg-[#08264a] p-6 text-white sm:p-8">
          <p className="text-sm font-semibold text-cyan-200">Writing practice complete</p>
          <h2 className="mt-2 text-2xl font-extrabold">Review and mark your answers</h2>
          <p className="mt-2 text-sm text-slate-300">
            Sentence tasks with a clear answer are marked automatically. Compare each open response with its sample and give yourself an unofficial 0–4 mark. Instructor feedback is separate and will appear in{" "}
            <Link className="font-semibold underline" href="/practice/feedback">My feedback</Link>.
          </p>
          {sentenceCount > 0 && (
            <p className="mt-4 font-semibold">{exactCount} of {sentenceCount} sentence responses match exactly.</p>
          )}
        </div>

        <ol className="space-y-4">
          {results.map((result, index) => (
            <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={result.questionId}>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
              <h3 className="mt-2 font-semibold leading-6 text-slate-900">{result.prompt}</h3>
              {result.isExact !== null && (
                <p className={`mt-3 inline-flex rounded-full px-3 py-1 text-sm font-bold ${
                  result.isExact ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                }`}>
                  Auto-mark: {result.isExact ? "Correct" : "Incorrect"}
                </p>
              )}
              <div className="mt-3 space-y-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Your response</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{result.responseText || "Not answered"}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-4 text-emerald-950">
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Sample answer</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{result.correctAnswer}</p>
                </div>
                {result.answerGuidance && (
                  <p className="text-sm leading-6 text-slate-600"><strong>Self-review:</strong> {result.answerGuidance}</p>
                )}
                {result.explanation && <p className="text-sm leading-6 text-slate-600">{result.explanation}</p>}
                {result.isExact === null && (
                  <PracticeSelfRating
                    initialRating={result.selfRating}
                    skill="WRITING"
                    submissionId={result.submissionId}
                  />
                )}
              </div>
            </li>
          ))}
        </ol>

        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={() => {
            setResponses({});
            setArrangedTiles({});
            setResults(null);
            setPracticeSessionId(window.crypto.randomUUID());
            setDraftStatus("idle");
            setDraftError("");
            setDirty(false);
            setError("");
          }}
          type="button"
        >
          <RotateCcw size={16} /> Try the set again
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Writing practice questions" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-bold text-slate-900">Writing practice set</h2>
          <p className="mt-1 text-sm text-slate-600">{questions.length} questions · drafts save automatically</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
          {answeredCount} / {questions.length} answered
        </span>
      </div>

      <ol className="space-y-4">
        {questions.map((question, index) => {
          const response = responses[question.id] ?? "";
          const wordCount = response.trim() ? response.trim().split(/\s+/).length : 0;
          return (
            <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={question.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {taskLabels[question.questionType] ?? "Writing task"}
                </span>
              </div>
              {question.questionType !== "ACADEMIC_DISCUSSION" && (
                <>
                  <h3 className="mt-3 font-semibold leading-6 text-slate-900">{question.prompt}</h3>
                  {question.instructions && <p className="mt-2 text-sm leading-6 text-slate-600">{question.instructions}</p>}
                </>
              )}
              {question.tiles.length > 0 && (
                <SentenceTileBuilder
                  onSelectionChange={(selectedTileIndices) =>
                    {
                      setDraftStatus("idle");
                      setDirty(true);
                      setArrangedTiles((current) => ({ ...current, [question.id]: selectedTileIndices }));
                    }
                  }
                  selectedTileIndices={arrangedTiles[question.id] ?? []}
                  tiles={question.tiles}
                />
              )}
              {question.tiles.length === 0 && question.questionType === "WRITE_AN_EMAIL" && (
                <EmailResponseEditor
                  disabled={submitting}
                  ariaLabel={`Your answer: ${question.prompt}`}
                  id={`writing-answer-${question.id}`}
                  onChange={(nextResponse) => {
                    setDraftStatus("idle");
                    setDirty(true);
                    setResponses((current) => ({ ...current, [question.id]: nextResponse }));
                  }}
                  recipient={question.emailTo}
                  subject={question.emailSubject}
                  value={response}
                />
              )}
              {question.tiles.length === 0 && question.questionType === "ACADEMIC_DISCUSSION" && (
                <AcademicDiscussionResponseEditor
                  disabled={submitting}
                  id={`writing-answer-${question.id}`}
                  instructions={question.instructions}
                  onChange={(nextResponse) => {
                    setDraftStatus("idle");
                    setDirty(true);
                    setResponses((current) => ({ ...current, [question.id]: nextResponse }));
                  }}
                  prompt={question.prompt}
                  value={response}
                />
              )}
              {question.tiles.length === 0 &&
                question.questionType !== "WRITE_AN_EMAIL" &&
                question.questionType !== "ACADEMIC_DISCUSSION" && (
                <>
                  <label className="mt-4 block text-sm font-semibold text-slate-700" htmlFor={`writing-answer-${question.id}`}>
                    Your answer
                  </label>
                  <textarea
                    aria-label={`Your answer: ${question.prompt}`}
                    className="mt-1 min-h-40 w-full rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    id={`writing-answer-${question.id}`}
                    maxLength={20_000}
                    onChange={(event) => {
                      setDraftStatus("idle");
                      setDirty(true);
                      setResponses((current) => ({ ...current, [question.id]: event.target.value }));
                    }}
                    placeholder="Write your response..."
                    value={response}
                  />
                  <p className="mt-1 text-right text-xs text-slate-500">{wordCount} words</p>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="text-sm text-slate-600" aria-live="polite">
          <p>
            {draftStatus === "saving" ? "Saving draft…" : draftStatus === "saved" ? "Draft saved." : dirty ? "Changes will save automatically." : "Drafts save automatically."}
          </p>
          {draftStatus === "error" && (
            <p className="mt-1 text-red-700">
              {draftError}{" "}
              <button className="font-semibold underline" onClick={() => setSaveRetry((current) => current + 1)} type="button">
                Retry save
              </button>
            </p>
          )}
        </div>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          disabled={submitting || answeredCount !== questions.length}
          onClick={() => void submitSet()}
          type="button"
        >
          {submitting ? "Submitting..." : answeredCount === questions.length
            ? "Submit for feedback & see samples"
            : `Answer all ${questions.length} questions to submit`} <Check size={16} />
        </button>
      </div>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
    </section>
  );
}

export default function WritingPracticeSession({
  questions,
  initialSessionIds,
  initialResponses,
}: {
  questions: WritingQuestion[];
  initialSessionIds: string[];
  initialResponses: Record<string, WritingDraft>;
}) {
  const questionSets = splitPracticeQuestions(questions);
  const [activeSetIndex, setActiveSetIndex] = useState<number | null>(null);

  return (
    <section aria-label="Writing practice sets" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-bold text-slate-900">Choose a writing set</h2>
        <p className="mt-1 text-sm text-slate-600">
          {questions.length} questions across {questionSets.length} sets. Each set has up to 25 questions, and drafts save automatically.
        </p>
      </div>
      <PracticeSetPicker
        activeSetIndex={activeSetIndex}
        counts={questionSets.map((set) => set.length)}
        onSelect={setActiveSetIndex}
        skill="Writing"
      />
      {questionSets.map((set, index) => {
        const setResponses = Object.fromEntries(set.flatMap((question) =>
          initialResponses[question.id] ? [[question.id, initialResponses[question.id]]] : [],
        ));
        const sessionId = initialSessionIds[index];
        return (
          <div hidden={activeSetIndex !== index} key={`${sessionId}-writing-set-${index + 1}`}>
            <WritingPracticeSet
              initialResponses={setResponses}
              initialSessionId={sessionId}
              questions={set}
            />
          </div>
        );
      })}
    </section>
  );
}
