"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Headphones, RotateCcw } from "lucide-react";
import { saveObjectivePracticeDraftAction, submitPracticeSetAction } from "@/actions/practice/practice-actions";
import type { PracticeDifficulty, PracticeSkill } from "@/services/practice/practice-level";
import { getPracticeSetKey } from "@/services/practice/practice-set-key";
import { getLockedSequenceIds, isPassingScore } from "@/services/practice/sequencing";
import AssessmentMark from "./assessment-mark";
import InlinePassageBlanks from "./inline-passage-blanks";
import MultipleChoiceOptions from "./multiple-choice-options";
import BrowserSpeechButton from "./browser-speech-button";

type PracticeSessionQuestion = {
  id: string;
  materialId: string | null;
  prompt: string;
  instructions: string | null;
  options: Array<{ id: string; text: string }>;
  blankNumber: number | null;
  answerPrefix: string | null;
  answerLength: number | null;
};

type PracticeSet = {
  id: string;
  title: string;
  level: PracticeDifficulty;
  content: string | null;
  materials?: Array<{
    id: string;
    title: string;
    content: string | null;
    mediaUrl: string | null;
    transcript: string | null;
  }>;
  mediaUrl: string | null;
  transcript: string | null;
  questions: PracticeSessionQuestion[];
};

type PracticeResult = {
  questionId: string;
  prompt: string;
  isCorrect: boolean;
  userAnswer: string | null;
  correctAnswer: string;
  explanation: string | null;
};

const levelLabels: Record<PracticeDifficulty, string> = {
  EASY: "Level 1 · Starter",
  MEDIUM: "Level 2 · Intermediate",
  HARD: "Level 3 · Advanced",
};

const levelStyles: Record<PracticeDifficulty, string> = {
  EASY: "border-emerald-200 bg-emerald-50 text-emerald-800",
  MEDIUM: "border-blue-200 bg-blue-50 text-blue-800",
  HARD: "border-violet-200 bg-violet-50 text-violet-800",
};

type UserAnswer = { optionId: string; responseText: string };
type SavedPracticeDraft = {
  attemptId: string;
  answers: Array<{
    questionId: string;
    selectedOptionId: string | null;
    responseText: string | null;
  }>;
};

function getSubmittedAnswers(set: PracticeSet, currentAnswers: Record<string, UserAnswer>) {
  return set.questions.map((question) => {
    const answer = currentAnswers[question.id];
    const suffix = answer?.responseText.trim() ?? "";
    return {
      questionId: question.id,
      selectedOptionId: answer?.optionId || null,
      responseText: suffix ? `${question.answerPrefix ?? ""}${suffix}` : null,
    };
  });
}

export default function PracticeSession({
  skill,
  sets,
  initialDrafts,
  initialPassedSetKeys,
  allQuestionsAtOnce = false,
}: {
  skill: PracticeSkill;
  sets: PracticeSet[];
  initialDrafts: Record<string, SavedPracticeDraft>;
  initialPassedSetKeys: string[];
  allQuestionsAtOnce?: boolean;
}) {
  const levels = useMemo(
    () => (["EASY", "MEDIUM", "HARD"] as const).filter((level) => sets.some((set) => set.level === level)),
    [sets],
  );
  const [selectedLevel, setSelectedLevel] = useState<PracticeDifficulty>(levels[0] ?? "EASY");
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState(initialDrafts);
  const [newlyPassedSetKeys, setNewlyPassedSetKeys] = useState<Set<string>>(() => new Set());
  const passedSetKeys = useMemo(
    () => new Set([...initialPassedSetKeys, ...newlyPassedSetKeys]),
    [initialPassedSetKeys, newlyPassedSetKeys],
  );
  const [results, setResults] = useState<PracticeResult[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const pendingSaveRef = useRef<Promise<void> | null>(null);

  const visibleSets = sets.filter((set) => set.level === selectedLevel);
  const setKeys = sets.map((set) => getPracticeSetKey(set.questions.map((question) => question.id)));
  const lockedSetKeys = getLockedSequenceIds(setKeys, passedSetKeys);
  const activeSet = sets.find((set) => set.id === activeSetId) ?? null;
  const answeredCount = activeSet?.questions.filter((question) => {
    const answer = answers[question.id];
    return Boolean(answer?.optionId || answer?.responseText.trim());
  }).length ?? 0;

  function startSet(set: PracticeSet) {
    const setKey = getPracticeSetKey(set.questions.map((question) => question.id));
    const draft = drafts[setKey];
    const restoredAnswers: Record<string, UserAnswer> = {};
    for (const savedAnswer of draft?.answers ?? []) {
      const question = set.questions.find(({ id }) => id === savedAnswer.questionId);
      let responseText = savedAnswer.responseText ?? "";
      if (question?.answerPrefix && responseText.startsWith(question.answerPrefix)) {
        responseText = responseText.slice(question.answerPrefix.length);
      }
      restoredAnswers[savedAnswer.questionId] = {
        optionId: savedAnswer.selectedOptionId ?? "",
        responseText,
      };
    }
    setActiveSetId(set.id);
    setQuestionIndex(0);
    setAnswers(restoredAnswers);
    setActiveAttemptId(draft?.attemptId ?? crypto.randomUUID());
    setResults(null);
    setError("");
    setSaveStatus(draft ? "Draft restored" : "");
  }

  function updateAnswer(questionId: string, update: Partial<UserAnswer>) {
    setAnswers((current) => ({
      ...current,
      [questionId]: {
        optionId: current[questionId]?.optionId ?? "",
        responseText: current[questionId]?.responseText ?? "",
        ...update,
      },
    }));
  }

  const persistDraft = useCallback(async () => {
    if (!activeSet || !activeAttemptId) return;
    const submittedAnswers = getSubmittedAnswers(activeSet, answers);
    if (!submittedAnswers.some((answer) => answer.selectedOptionId || answer.responseText?.trim())) return;
    const setKey = getPracticeSetKey(activeSet.questions.map((question) => question.id));
    const saved = await saveObjectivePracticeDraftAction(
      skill,
      setKey,
      activeSet.title,
      submittedAnswers,
      activeAttemptId,
    );
    setActiveAttemptId(saved.attemptId);
    setDrafts((current) => ({
      ...current,
      [setKey]: { attemptId: saved.attemptId, answers: submittedAnswers },
    }));
    setSaveStatus("Progress saved");
  }, [activeSet, activeAttemptId, answers, skill]);

  useEffect(() => {
    if (!activeSet || !activeAttemptId || submitting || results) return;
    const hasAnswers = activeSet.questions.some((question) => {
      const answer = answers[question.id];
      return Boolean(answer?.optionId || answer?.responseText.trim());
    });
    if (!hasAnswers) return;
    const timer = setTimeout(() => {
      setSaveStatus("Saving…");
      const save = persistDraft();
      pendingSaveRef.current = save;
      void save.catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Could not save your practice progress.");
        setSaveStatus("Save failed");
      }).finally(() => {
        if (pendingSaveRef.current === save) pendingSaveRef.current = null;
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [activeSet, activeAttemptId, answers, submitting, results, persistDraft]);

  async function finishSet() {
    if (!activeSet || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await pendingSaveRef.current;
      const setKey = getPracticeSetKey(activeSet.questions.map((question) => question.id));
      const submittedAnswers = getSubmittedAnswers(activeSet, answers);
      const submittedResults = await submitPracticeSetAction(
        skill,
        setKey,
        activeSet.title,
        submittedAnswers,
        activeAttemptId ?? undefined,
      );
      setResults(submittedResults);
      const correctCount = submittedResults.filter((result) => result.isCorrect).length;
      if (isPassingScore(correctCount, submittedResults.length)) {
        setNewlyPassedSetKeys((current) => new Set(current).add(setKey));
      }
      setDrafts((current) => {
        const next = { ...current };
        delete next[setKey];
        return next;
      });
      setSaveStatus("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not finish this practice set. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function returnToSets() {
    try {
      await pendingSaveRef.current;
      await persistDraft();
      setActiveSetId(null);
      setActiveAttemptId(null);
      setError("");
      setSaveStatus("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your practice progress.");
    }
  }

  if (!sets.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
        No practice sets are available yet.
      </p>
    );
  }

  if (!activeSet) {
    return (
      <section aria-label="Practice levels and sets" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Your answers are saved automatically as you work.</p>
          <Link className="text-sm font-bold text-blue-700 hover:text-blue-900" href="/practice/history">
            View practice history
          </Link>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose a practice level">
          {levels.map((level) => (
            <button
              aria-selected={selectedLevel === level}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                selectedLevel === level ? levelStyles[level] : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
              key={level}
              onClick={() => setSelectedLevel(level)}
              role="tab"
              type="button"
            >
              {levelLabels[level]}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {visibleSets.map((set) => {
            const sequenceIndex = sets.indexOf(set);
            const setKey = setKeys[sequenceIndex];
            const hasDraft = Boolean(drafts[setKey]);
            const passed = passedSetKeys.has(setKey);
            const locked = lockedSetKeys.has(setKey);
            const previousSet = sequenceIndex > 0 ? sets[sequenceIndex - 1] : null;

            return (
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={set.id}>
                <div className="flex items-start justify-between gap-3">
                  <span className={`rounded-full border px-3 py-1 text-[11px] font-bold ${levelStyles[set.level]}`}>
                    {levelLabels[set.level]}
                  </span>
                  <span className={`text-xs font-semibold ${passed ? "text-emerald-700" : locked ? "text-slate-500" : "text-blue-700"}`}>
                    {passed ? "Passed · 50%+" : locked ? "Locked" : hasDraft ? "Draft saved" : `Set ${sequenceIndex + 1}`}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{set.title}</h2>
                {set.materials && (
                  <>
                    <p className="mt-1 text-xs text-slate-500">
                      {set.materials.length} {skill === "READING" ? "passages" : "recordings"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                      {set.materials.slice(0, 2).map((material) => material.title).join(" · ")}
                      {set.materials.length > 2 ? ` · +${set.materials.length - 2} more` : ""}
                    </p>
                  </>
                )}
                <p className="mt-1 text-sm text-slate-600">
                  {set.questions.length} {set.questions.length === 1 ? "question" : "questions"}
                  {allQuestionsAtOnce ? " · answer all, submit once" : " · one at a time"}
                </p>
                {locked && previousSet && (
                  <p className="mt-3 text-sm text-amber-800">
                    Score at least 50% on Set {sequenceIndex} to unlock this set.
                  </p>
                )}
                <button
                  className="mt-5 h-10 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={locked}
                  onClick={() => startSet(set)}
                  type="button"
                >
                  {locked
                    ? "Locked"
                    : hasDraft
                      ? "Resume saved draft"
                      : passed
                        ? "Retake this set"
                        : "Start this set"}
                </button>
              </article>
            );
          })}
          {!visibleSets.length && (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-sm text-slate-600">
              No sets are available at this level yet.
            </p>
          )}
        </div>
      </section>
    );
  }

  const currentSet = activeSet;

  if (results) {
    const correctCount = results.filter((result) => result.isCorrect).length;
    const passed = isPassingScore(correctCount, results.length);
    return (
      <section aria-label="Practice results" className="space-y-5">
        <div className="rounded-2xl bg-[#08264a] p-6 text-white sm:p-8">
          <p className="text-sm font-semibold text-cyan-200">
            {passed ? "Passed · next set unlocked" : "Not passed · 50% required"} · {levelLabels[currentSet.level]}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold">{currentSet.title}</h2>
          <div className="mt-4 max-w-sm">
            <AssessmentMark score={correctCount} maxScore={results.length} />
          </div>
          <p className="mt-2 text-sm text-slate-300">{correctCount} of {results.length} questions correct.</p>
          <p className="mt-1 text-sm text-slate-300">Correct selections are marked green; incorrect answers are marked red.</p>
        </div>

        <ol className="space-y-3">
          {results.map((result, index) => {
            const isAnswered = Boolean(result.userAnswer?.trim());
            const isCorrect = isAnswered && result.isCorrect;
            const answerClass = isCorrect
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : isAnswered
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-slate-200 bg-slate-50 text-slate-700";

            return (
              <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" key={result.questionId}>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
                <h3 className="mt-2 font-semibold leading-6 text-slate-900">{result.prompt}</h3>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div className={`rounded-lg border p-3 ${answerClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <strong>Your answer:</strong>
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-bold">
                          <CircleCheck aria-hidden="true" size={16} /> Correct
                        </span>
                      ) : isAnswered ? (
                        <span className="inline-flex items-center gap-1 font-bold">
                          <CircleX aria-hidden="true" size={16} /> Incorrect
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1">{result.userAnswer || "Not answered"}</p>
                  </div>
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                    <strong>Correct answer:</strong> {result.correctAnswer}
                  </p>
                </div>
                {result.explanation && <p className="mt-3 text-sm leading-6 text-slate-600">{result.explanation}</p>}
              </li>
            );
          })}
        </ol>

        {currentSet.materials?.some((material) => material.transcript) ? (
          <details className="rounded-2xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer font-semibold text-slate-800">Reveal recording transcripts</summary>
            <div className="mt-4 space-y-4">
              {currentSet.materials.filter((material) => material.transcript).map((material) => (
                <div key={material.id}>
                  <h3 className="font-semibold text-slate-800">{material.title}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{material.transcript}</p>
                </div>
              ))}
            </div>
          </details>
        ) : currentSet.transcript ? (
          <details className="rounded-2xl border border-slate-200 bg-white p-5">
            <summary className="cursor-pointer font-semibold text-slate-800">Reveal recording transcript</summary>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{currentSet.transcript}</p>
          </details>
        ) : null}

        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={() => {
            setActiveSetId(null);
            setActiveAttemptId(null);
            setResults(null);
          }}
          type="button"
        >
          <RotateCcw size={16} /> Choose another set
        </button>
      </section>
    );
  }

  if (allQuestionsAtOnce) {
    const materials = currentSet.materials ?? [];
    const questionsWithoutPassage = currentSet.questions.filter((question) =>
      !materials.some((material) => material.id === question.materialId),
    );

    function renderQuestions(questions: PracticeSessionQuestion[]) {
      const choiceQuestions = questions.filter((question) => question.options.length > 0);
      return choiceQuestions.length > 0 ? (
        <ol className="mt-5 divide-y divide-slate-100">
          {choiceQuestions.map((question) => {
            const index = currentSet.questions.indexOf(question);
            const selectedOptionId = answers[question.id]?.optionId ?? "";
            return (
              <li className="py-5 first:pt-0 last:pb-0" key={question.id}>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
                <h3 className="mt-2 font-semibold leading-6 text-slate-900">{question.prompt}</h3>
                {question.instructions && <p className="mt-2 text-sm leading-6 text-slate-600">{question.instructions}</p>}
                <MultipleChoiceOptions
                  legend={`Choose an answer for question ${index + 1}`}
                  name={`practice-question-${question.id}`}
                  onChange={(optionId) => updateAnswer(question.id, { optionId })}
                  options={question.options}
                  selectedOptionId={selectedOptionId}
                  spacing="compact"
                />
              </li>
            );
          })}
        </ol>
      ) : null;
    }

    const submitAllAnswers = () => void finishSet();

    return (
      <section aria-label="Complete the passage and answer its questions" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <button
            className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            onClick={() => void returnToSets()}
            type="button"
          >
            <ArrowLeft size={16} /> All sets
          </button>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-bold ${levelStyles[currentSet.level]}`}>
            {levelLabels[currentSet.level]}
          </span>
          <span className="text-sm font-semibold text-slate-600">
            {currentSet.questions.length} questions · {materials.length} {skill === "READING" ? "passages" : "recordings"}
          </span>
        </div>

        <div className="space-y-5">
          {materials.map((material, materialIndex) => {
            const materialQuestions = currentSet.questions.filter((question) => question.materialId === material.id);
            const inlineBlanks = materialQuestions.flatMap((question) => {
              if (question.blankNumber === null) return [];
              const value = answers[question.id]?.responseText ?? "";
              return [{
                number: question.blankNumber,
                value,
                answerLength: question.answerLength,
                displayLength: question.answerLength ?? value.length + 20,
                disabled: submitting,
                onChange: (responseText: string) => updateAnswer(question.id, { responseText }),
              }];
            });
            return (
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" key={material.id}>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  {skill === "READING" ? "Passage" : "Recording"} {materialIndex + 1}
                </p>
                <h2 className="mt-2 text-xl font-extrabold text-slate-900">{material.title}</h2>
                {material.mediaUrl && (
                  <div className="sticky top-16 z-20 mt-4 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wider text-teal-700">Recording audio</p>
                    <audio aria-label={`Listen to ${material.title}`} className="w-full" controls src={material.mediaUrl} />
                  </div>
                )}
                {!material.mediaUrl && skill === "LISTENING" && material.transcript && (
                  <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-teal-800">Recording audio · generated in your browser</p>
                    <BrowserSpeechButton label="Play recording" text={material.transcript} />
                  </div>
                )}
                {!material.mediaUrl && skill === "LISTENING" && !material.transcript && (
                  <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Audio is not available for this recording.</p>
                )}
                {material.content && (
                  <div className="mt-5 rounded-xl bg-blue-50/70 p-4 text-sm leading-7 text-slate-700 sm:p-5">
                    <InlinePassageBlanks content={material.content} blanks={inlineBlanks} />
                  </div>
                )}
                {renderQuestions(materialQuestions)}
              </article>
            );
          })}
          {questionsWithoutPassage.length > 0 && (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-xl font-extrabold text-slate-900">Additional questions</h2>
              {renderQuestions(questionsWithoutPassage)}
            </article>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-sm text-slate-600">
            <p>{answeredCount} of {currentSet.questions.length} answered. You can change any answer before submitting.</p>
            {saveStatus && <p aria-live="polite" className="mt-1 text-xs font-semibold text-emerald-700" role="status">{saveStatus}</p>}
          </div>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            disabled={submitting}
            onClick={submitAllAnswers}
            type="button"
          >
            {submitting ? "Submitting..." : "Submit passage & see answers"} <Check size={16} />
          </button>
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      </section>
    );
  }

  const currentQuestion = currentSet.questions[questionIndex];
  if (!currentQuestion) return null;
  const currentAnswer = answers[currentQuestion.id] ?? { optionId: "", responseText: "" };
  const passageQuestion = (question: PracticeSessionQuestion) => question.blankNumber !== null;
  const isInlineBlank = passageQuestion(currentQuestion) && currentSet.content !== null;
  const inlineBlanks = currentSet.questions.flatMap((question) => {
    if (question.blankNumber === null) return [];
    const isCurrent = question.id === currentQuestion.id;
    const value = answers[question.id]?.responseText ?? "";
    return [{
      number: question.blankNumber,
      value,
      answerLength: question.answerLength,
      displayLength: question.answerLength ?? value.length + 20,
      disabled: !isCurrent || submitting,
      appearance: isCurrent ? "practice" as const : "inactive" as const,
      onChange: (responseText: string) => updateAnswer(question.id, { responseText }),
    }];
  });

  return (
    <section aria-label="Current practice question" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <button
          className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          onClick={() => void returnToSets()}
          type="button"
        >
          <ArrowLeft size={16} /> All sets
        </button>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-bold ${levelStyles[currentSet.level]}`}>
          {levelLabels[currentSet.level]}
        </span>
        <span className="text-sm font-semibold text-slate-600">
          Question {questionIndex + 1} of {currentSet.questions.length}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-200" aria-label="Set progress">
        <div
          className="h-full rounded-full bg-blue-600 transition-all"
          style={{ width: `${((questionIndex + 1) / currentSet.questions.length) * 100}%` }}
        />
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">{currentSet.title}</p>
            <h2 className="mt-2 text-lg font-bold text-slate-900">Question {questionIndex + 1}</h2>
          </div>
          {currentSet.mediaUrl && (
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Headphones size={20} />
            </span>
          )}
        </div>

        {currentSet.mediaUrl && (
          <audio aria-label={`Listen to ${currentSet.title}`} className="mt-5 w-full" controls src={currentSet.mediaUrl} />
        )}
        {!currentSet.mediaUrl && skill === "LISTENING" && (
          <p className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Audio is not available for this recording.</p>
        )}
        {currentSet.content && (
          <div className="mt-5 rounded-xl bg-blue-50/70 p-4 text-sm leading-7 text-slate-700 sm:p-5">
            <InlinePassageBlanks content={currentSet.content} blanks={inlineBlanks} />
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            {isInlineBlank ? "Complete the word in the passage" : `Question ${questionIndex + 1} · Your turn`}
          </p>
          <h3 className="mt-2 font-semibold leading-6 text-slate-900">{currentQuestion.prompt}</h3>
          {currentQuestion.instructions && <p className="mt-2 text-sm leading-6 text-slate-600">{currentQuestion.instructions}</p>}

          {currentQuestion.options.length > 0 ? (
            <MultipleChoiceOptions
              legend="Choose an answer"
              name={`practice-question-${currentQuestion.id}`}
              onChange={(optionId) => updateAnswer(currentQuestion.id, { optionId })}
              options={currentQuestion.options}
              selectedOptionId={currentAnswer.optionId}
            />
          ) : !isInlineBlank ? (
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Your answer
              <input
                className="mt-1 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                maxLength={currentQuestion.answerLength ?? undefined}
                onChange={(event) => updateAnswer(currentQuestion.id, { responseText: event.target.value })}
                placeholder="Type your answer"
                value={currentAnswer.responseText}
              />
            </label>
          ) : (
            <p className="mt-3 text-xs font-medium text-slate-500">
              Letters entered: {currentAnswer.responseText.length} / {currentQuestion.answerLength ?? "—"}
            </p>
          )}
        </div>
      </article>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-500">
          <p>{answeredCount} of {currentSet.questions.length} answered · You can skip and return.</p>
          {saveStatus && <p aria-live="polite" className="mt-1 text-xs font-semibold text-emerald-700" role="status">{saveStatus}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 disabled:opacity-40"
            disabled={questionIndex === 0 || submitting}
            onClick={() => setQuestionIndex((current) => current - 1)}
            type="button"
          >
            <ArrowLeft size={16} /> Previous
          </button>
          {questionIndex < currentSet.questions.length - 1 ? (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
              onClick={() => setQuestionIndex((current) => current + 1)}
              type="button"
            >
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              disabled={submitting}
              onClick={() => void finishSet()}
              type="button"
            >
              {submitting ? "Finishing..." : "Finish set & see answers"} <Check size={16} />
            </button>
          )}
        </div>
      </div>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
    </section>
  );
}
