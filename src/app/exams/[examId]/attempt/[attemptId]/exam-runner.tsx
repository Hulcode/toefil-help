"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  advanceExamSectionAction,
  markExamAudioPlayedAction,
  pauseExamAction,
  resumeExamAction,
  saveAnswerAction,
} from "@/actions/exams/exam-actions";
import { groupQuestionsByMaterial } from "@/services/exams/exam-question-groups";
import InlinePassageBlanks from "@/components/student/inline-passage-blanks";
import ExamQuestionCard from "./exam-question-card";

type Question = {
  id: string;
  prompt: string;
  skill: string;
  questionType: string;
  instructions: string | null;
  passage: { title: string; content: string } | null;
  audioUrl: string | null;
  audioText?: string | null;
  audioKey?: string | null;
  options: Array<{ id: string; text: string }>;
  metadata: {
    tiles?: string[];
    responseTimeSec?: number;
    visualAssetUrl?: string;
    visualAlt?: string;
    emailTo?: string;
    emailSubject?: string;
    blankNumber?: number;
    answerPrefix?: string;
    answerLength?: number;
  };
};

type Section = {
  id: string;
  title: string;
  skill: string;
  instructions: string | null;
  durationSec: number;
  questions: Question[];
};

type SavedAnswer = { optionId: string | null; answerText: string | null };

function getActionErrorMessage(caught: unknown, fallback: string) {
  if (
    caught instanceof Error &&
    !caught.message.includes("An error occurred in the Server Components render")
  ) {
    return caught.message;
  }
  return fallback;
}

export default function ExamRunner({
  attemptId,
  title,
  sections,
  initialAnswers,
  initialQuestionIndex,
  initialSectionNumber,
  initialSectionStartedAt,
  initialPausedRemainingMs,
  initialPlayedAudioKeys,
  initialReviewQuestionIds,
}: {
  attemptId: string;
  title: string;
  sections: Section[];
  initialAnswers: Record<string, SavedAnswer>;
  initialQuestionIndex: number;
  initialSectionNumber: number;
  initialSectionStartedAt: string;
  initialPausedRemainingMs: number | null;
  initialPlayedAudioKeys: string[];
  initialReviewQuestionIds: string[];
}) {
  const router = useRouter();
  const section = sections[0];
  const questionGroups = useMemo(() => groupQuestionsByMaterial(section.questions), [section.questions]);
  const initialGroupIndex = questionGroups.findIndex((group) =>
    group.questions.some((question) => question.id === section.questions[initialQuestionIndex]?.id),
  );
  const [answers, setAnswers] = useState(initialAnswers);
  const [transitioning, setTransitioning] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(initialQuestionIndex);
  const [activeGroupIndex, setActiveGroupIndex] = useState(Math.max(0, initialGroupIndex));
  const [sectionStartedAt, setSectionStartedAt] = useState(initialSectionStartedAt);
  const [isPaused, setIsPaused] = useState(initialPausedRemainingMs !== null);
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialPausedRemainingMs === null ? 0 : Math.ceil(initialPausedRemainingMs / 1000),
  );
  const [timeVisible, setTimeVisible] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localRecordingUrl, setLocalRecordingUrl] = useState("");
  const [localRecordingQuestionId, setLocalRecordingQuestionId] = useState<string | null>(null);
  const [reviewIds, setReviewIds] = useState(initialReviewQuestionIds);
  const [playedAudioKeys, setPlayedAudioKeys] = useState(() => new Set(initialPlayedAudioKeys));
  const [questionNavigatorOpen, setQuestionNavigatorOpen] = useState(false);
  const [showFinishConfirmation, setShowFinishConfirmation] = useState(false);
  const groupScrollRequestedRef = useRef(false);
  const questionToScrollRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localRecordingUrlRef = useRef(localRecordingUrl);
  useEffect(() => {
    localRecordingUrlRef.current = localRecordingUrl;
  }, [localRecordingUrl]);
  const advancingRef = useRef(false);
  const savedAnswersRef = useRef(new Map(
    Object.entries(initialAnswers).map(([id, answer]) => [id, JSON.stringify(answer)]),
  ));
  const pendingAnswersRef = useRef(new Map<string, { value: string; promise: Promise<void> }>());

  const deadline = useMemo(
    () => new Date(sectionStartedAt).getTime() + section.durationSec * 1000,
    [sectionStartedAt, section.durationSec],
  );
  const allQuestionsAnswered = section.questions.every((item) => {
    const answer = answers[item.id];
    return item.options.length ? Boolean(answer?.optionId) : Boolean(answer?.answerText?.trim());
  });
  const answeredCount = section.questions.filter((item) => {
    const answer = answers[item.id];
    return item.options.length ? Boolean(answer?.optionId) : Boolean(answer?.answerText?.trim());
  }).length;
  const canNavigate = !isPaused && !busy && !transitioning && !recording && !uploading && !localRecordingUrl && remainingSeconds > 0;
  const canPause = !isPaused && !busy && !transitioning && !recording && !uploading && !localRecordingUrl && !showFinishConfirmation && remainingSeconds > 0;

  const persistAnswer = useCallback(async function saveAnswer(questionId: string, answer: SavedAnswer) {
    const value = JSON.stringify(answer);
    if (savedAnswersRef.current.get(questionId) === value) return;
    const pending = pendingAnswersRef.current.get(questionId);
    if (pending) {
      await pending.promise;
      if (pending.value === value) return;
      return saveAnswer(questionId, answer);
    }

    const formData = new FormData();
    formData.set("attemptId", attemptId);
    formData.set("questionId", questionId);
    if (answer.optionId) formData.set("optionId", answer.optionId);
    if (answer.answerText) formData.set("answerText", answer.answerText);
    const promise = saveAnswerAction(formData);
    pendingAnswersRef.current.set(questionId, { value, promise });
    try {
      await promise;
      savedAnswersRef.current.set(questionId, value);
    } finally {
      if (pendingAnswersRef.current.get(questionId)?.promise === promise) {
        pendingAnswersRef.current.delete(questionId);
      }
    }
  }, [attemptId]);

  useEffect(() => {
    if (isPaused) return;
    const tick = () => setRemainingSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadline, isPaused]);

  useEffect(() => {
    if (isPaused) return;
    const timers = Object.entries(answers).flatMap(([questionId, answer]) => {
      const hasAnswer = Boolean(answer.optionId || answer.answerText?.trim());
      const hasPreviouslySaved = savedAnswersRef.current.has(questionId);
      if (!hasAnswer && !hasPreviouslySaved) return [];
      if (savedAnswersRef.current.get(questionId) === JSON.stringify(answer)) return [];
      return [setTimeout(() => {
        void persistAnswer(questionId, answer).catch((caught: unknown) => {
          setError(getActionErrorMessage(caught, "Could not save your answer. Please try again."));
        });
      }, 500)];
    });
    return () => timers.forEach(clearTimeout);
  }, [answers, isPaused, persistAnswer]);

  useEffect(() => () => {
    if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
    if (localRecordingUrlRef.current.startsWith("blob:")) URL.revokeObjectURL(localRecordingUrlRef.current);
    recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
  }, []);

  function setQuestionAnswer(questionId: string, answer: SavedAnswer) {
    setAnswers((current) => ({ ...current, [questionId]: answer }));
    setError("");
  }

  async function saveAllAnswers() {
    await Promise.all(Object.entries(answers).flatMap(([questionId, answer]) => {
      const hasAnswer = Boolean(answer.optionId || answer.answerText?.trim());
      const hasPreviouslySaved = savedAnswersRef.current.has(questionId);
      if (!hasAnswer && !hasPreviouslySaved) return [];
      return [persistAnswer(questionId, answer)];
    }));
  }

  async function advanceSection(saveCurrentResponse = false) {
    if (advancingRef.current) return;
    advancingRef.current = true;
    setBusy(true);
    setError("");
    try {
      if (saveCurrentResponse) await saveAllAnswers();
      if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.onstop = null;
        recorderRef.current.stop();
        recorderRef.current.stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        setRecordingQuestionId(null);
      }
      const state = await advanceExamSectionAction(attemptId);
      if (state.completed) {
        router.replace(state.resultUrl);
        return;
      }
      setTransitioning(true);
      discardRecording();
      router.refresh();
    } catch (caught) {
      setError(getActionErrorMessage(caught, "Could not continue to the next section. Please retry."));
      advancingRef.current = false;
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (isPaused || remainingSeconds !== 0 || Date.now() < deadline || advancingRef.current) return;
    void advanceSection();
    // The timer is the only dependency that should initiate an automatic transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline, isPaused, remainingSeconds]);

  useEffect(() => {
    const questionIndexToScroll = questionToScrollRef.current;
    if (questionIndexToScroll !== null) {
      questionToScrollRef.current = null;
      document.getElementById(`exam-question-${questionIndexToScroll}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (groupScrollRequestedRef.current) {
      groupScrollRequestedRef.current = false;
      document.getElementById(`exam-question-group-${activeGroupIndex}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeGroupIndex]);

  async function pauseCurrentExam() {
    setBusy(true);
    setError("");
    try {
      await saveAllAnswers();
      const remainingMs = await pauseExamAction(attemptId, questionIndex, reviewIds);
      setRemainingSeconds(Math.ceil(remainingMs / 1000));
      setIsPaused(true);
    } catch (caught) {
      setError(getActionErrorMessage(caught, "Could not pause the exam. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function resumeExam() {
    setBusy(true);
    setError("");
    try {
      const state = await resumeExamAction(attemptId);
      setSectionStartedAt(state.activeSectionStartedAt);
      setQuestionIndex(state.activeQuestionIndex);
      setReviewIds(state.reviewQuestionIds);
      setRemainingSeconds(Math.max(
        0,
        Math.ceil((Date.parse(state.activeSectionStartedAt) + section.durationSec * 1000 - Date.now()) / 1000),
      ));
      setIsPaused(false);
    } catch (caught) {
      setError(getActionErrorMessage(caught, "Could not resume the exam. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function markAudioPlayed(audioKey: string) {
    try {
      const result = await markExamAudioPlayedAction(attemptId, audioKey);
      setPlayedAudioKeys((current) => new Set(current).add(audioKey));
      return result.alreadyPlayed;
    } catch (caught) {
      const message = getActionErrorMessage(caught, "Could not start this recording. Please try again.");
      setError(message);
      throw new Error(message);
    }
  }

  function finishSection() {
    setShowFinishConfirmation(false);
    void advanceSection(true);
  }

  async function moveToQuestion(targetIndex: number) {
    if (!canNavigate) return;
    const targetQuestion = section.questions[targetIndex];
    if (!targetQuestion) return;
    const targetGroupIndex = questionGroups.findIndex((group) =>
      group.questions.some((question) => question.id === targetQuestion.id),
    );
    if (targetGroupIndex < 0) return;

    setBusy(true);
    setError("");
    try {
      await saveAllAnswers();
      setQuestionIndex(targetIndex);
      if (targetGroupIndex === activeGroupIndex) {
        groupScrollRequestedRef.current = false;
        document.getElementById(`exam-question-${targetIndex}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else {
        groupScrollRequestedRef.current = false;
        questionToScrollRef.current = targetIndex;
        setActiveGroupIndex(targetGroupIndex);
      }
    } catch (caught) {
      setError(getActionErrorMessage(caught, "Could not save your responses. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function moveToGroup(targetGroupIndex: number) {
    if (!canNavigate || targetGroupIndex < 0 || targetGroupIndex >= questionGroups.length) return;
    const targetQuestionIndex = section.questions.indexOf(questionGroups[targetGroupIndex].questions[0]);
    setBusy(true);
    setError("");
    try {
      await saveAllAnswers();
      setQuestionIndex(targetQuestionIndex);
      questionToScrollRef.current = null;
      groupScrollRequestedRef.current = true;
      setActiveGroupIndex(targetGroupIndex);
    } catch (caught) {
      setError(getActionErrorMessage(caught, "Could not save your responses. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function startRecording(question: Question) {
    if (recording || uploading || localRecordingUrl || remainingSeconds <= 0) return;
    setRecordingQuestionId(question.id);
    setRecording(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (remainingSeconds <= 0 || advancingRef.current || transitioning) {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        setRecordingQuestionId(null);
        setError("The section ended before recording could start.");
        return;
      }
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setLocalRecordingUrl(URL.createObjectURL(blob));
        setLocalRecordingQuestionId(question.id);
        setRecording(false);
        setRecordingQuestionId(null);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      recorderRef.current = recorder;
      const seconds = question.metadata.responseTimeSec;
      if (seconds) {
        recordingTimeoutRef.current = setTimeout(() => {
          if (recorder.state === "recording") recorder.stop();
        }, seconds * 1000);
      }
    } catch (caught) {
      setRecording(false);
      setRecordingQuestionId(null);
      setError(caught instanceof Error ? caught.message : "Microphone access failed.");
    }
  }

  function stopRecording() {
    if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  async function uploadRecording(questionId: string) {
    if (!localRecordingUrl || localRecordingQuestionId !== questionId) return;
    setUploading(true);
    setError("");
    try {
      const signResponse = await fetch("/api/integrations/cloudinary/sign", { method: "POST" });
      const signed = await signResponse.json() as {
        error?: string;
        timestamp: number;
        publicId: string;
        signature: string;
        cloudName: string;
        apiKey: string;
      };
      if (!signResponse.ok) {
        throw new Error(signed.error ?? `Audio upload setup failed (HTTP ${signResponse.status}).`);
      }
      const audio = await fetch(localRecordingUrl);
      const blob = await audio.blob();
      const form = new FormData();
      form.set("file", blob, "exam-speaking-response.webm");
      form.set("api_key", signed.apiKey);
      form.set("timestamp", String(signed.timestamp));
      form.set("signature", signed.signature);
      form.set("public_id", signed.publicId);
      form.set("folder", "speaking-recordings");
      const upload = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/video/upload`, {
        method: "POST",
        body: form,
      });
      if (!upload.ok) throw new Error("Audio upload failed.");
      const asset = await upload.json() as { secure_url: string };
      setQuestionAnswer(questionId, { optionId: null, answerText: asset.secure_url });
      if (localRecordingUrl.startsWith("blob:")) URL.revokeObjectURL(localRecordingUrl);
      setLocalRecordingUrl("");
      setLocalRecordingQuestionId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Audio upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function discardRecording() {
    if (localRecordingUrl.startsWith("blob:")) URL.revokeObjectURL(localRecordingUrl);
    setLocalRecordingUrl("");
    setLocalRecordingQuestionId(null);
  }

  function toggleReviewMark(questionId: string) {
    setReviewIds((current) => current.includes(questionId)
      ? current.filter((id) => id !== questionId)
      : [...current, questionId]);
  }

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, "0");
  const progressPercent = Math.round((answeredCount / section.questions.length) * 100);
  const activeGroup = questionGroups[activeGroupIndex];
  const activeGroupFirstQuestion = activeGroup
    ? section.questions.indexOf(activeGroup.questions[0]) + 1
    : 0;
  const activeGroupLastQuestion = activeGroup
    ? section.questions.indexOf(activeGroup.questions[activeGroup.questions.length - 1]) + 1
    : 0;
  const groupName = section.skill === "READING"
    ? "passage"
    : section.skill === "LISTENING"
      ? "recording"
      : "task";
  const renderedAudioKeys = new Set<string>();

  return (
    <main className="min-h-screen bg-[#e8e8e8] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-blue-900/20 bg-[#2166c2] text-white shadow-sm">
        <div className="mx-auto flex min-h-12 max-w-[1280px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              className="rounded-md border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/20 disabled:opacity-50"
              disabled={isPaused ? busy || transitioning : !canPause}
              onClick={() => void (isPaused ? resumeExam() : pauseCurrentExam())}
              title={localRecordingUrl || recording || uploading ? "Finish or discard the current recording before pausing." : undefined}
              type="button"
            >
              {busy ? "Saving..." : isPaused ? "Resume exam" : "Pause exam"}
            </button>
            <span className="text-xs font-bold uppercase tracking-wide">{section.skill}</span>
            <span aria-hidden="true" className="hidden h-4 border-l border-white/30 sm:block" />
            <span className="text-xs text-blue-50">Question {questionIndex + 1} of {section.questions.length}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="min-w-[48px] text-right font-mono text-sm font-bold tabular-nums sm:text-base">
              <span aria-live="polite">{timeVisible ? `${minutes}:${seconds}` : "--:--"}</span>
              {isPaused && <span className="ml-1 font-sans text-[10px] font-medium">PAUSED</span>}
            </div>
            <button
              aria-label={timeVisible ? "Hide timer" : "Show timer"}
              className="hidden rounded-md border border-white/30 px-2.5 py-1.5 text-xs font-medium hover:bg-white/10 sm:block"
              onClick={() => setTimeVisible((visible) => !visible)}
              type="button"
            >
              {timeVisible ? "Hide time" : "Show time"}
            </button>
            <button
              aria-expanded={questionNavigatorOpen}
              className="rounded-md border border-white/30 px-2.5 py-1.5 text-xs font-medium hover:bg-white/10"
              onClick={() => setQuestionNavigatorOpen((open) => !open)}
              type="button"
            >
              Review
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto min-h-[calc(100vh-3rem)] max-w-[780px] bg-white px-5 pb-10 pt-6 shadow-sm sm:px-10">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">{title} · Section {initialSectionNumber} of 4</p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">{section.title}</h1>
          </div>
          <div className="flex min-w-24 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="text-xs tabular-nums text-slate-500">{answeredCount}/{section.questions.length}</span>
          </div>
        </div>

        {section.instructions && <p className="mb-5 text-sm leading-6 text-slate-600">{section.instructions}</p>}
        {isPaused && (
          <section aria-live="polite" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
            <div>
              <h2 className="font-semibold">Your test is paused</h2>
              <p className="mt-1 text-sm">Your answers, question position, and remaining time are saved. The timer will resume when you continue.</p>
            </div>
            {timeVisible && <span className="font-mono text-lg font-semibold">{minutes}:{seconds} remaining</span>}
          </section>
        )}

        <section aria-label="Question navigation" className="mb-5 rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4">
          <p className="text-sm font-medium text-slate-700">
            {questionNavigatorOpen ? "Review questions" : "Question navigation"}
            <span className="ml-2 font-normal text-slate-500">· {answeredCount} of {section.questions.length} answered</span>
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">{reviewIds.length} marked</span>
            {allQuestionsAnswered && (
              <button
                className="h-9 rounded-md bg-blue-600 px-3 text-sm font-medium text-white disabled:opacity-50"
                disabled={!canNavigate}
                onClick={() => setShowFinishConfirmation(true)}
                type="button"
              >
                {initialSectionNumber < 4 ? "Finish section" : "Submit exam"}
              </button>
            )}
          </div>
        </div>
        {questionNavigatorOpen && (
          <div className="border-t border-slate-200 p-3 sm:p-4">
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
              {section.questions.map((item, index) => {
                const answer = answers[item.id];
                const answered = item.options.length ? Boolean(answer?.optionId) : Boolean(answer?.answerText?.trim());
                const marked = reviewIds.includes(item.id);
                const current = index === questionIndex;
                return (
                  <button
                    aria-current={current ? "page" : undefined}
                    aria-label={`Question ${index + 1}${answered ? ", answered" : ", unanswered"}${marked ? ", marked for review" : ""}`}
                    className={`relative h-9 rounded-md border text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                      current ? "border-blue-600 bg-blue-600 text-white" :
                        marked ? "border-amber-500 bg-amber-50 text-amber-900" :
                          answered ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white"
                    }`}
                    disabled={!canNavigate}
                    key={item.id}
                    onClick={() => void moveToQuestion(index)}
                    type="button"
                  >
                    {index + 1}
                    {marked && <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500" />}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-slate-500">Green: answered · Amber: marked for review · Select a number to move to that question.</p>
          </div>
        )}
        </section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <p>Answer the questions for this {groupName}. Your answers save as you move between groups.</p>
          <p className="font-medium text-slate-900">
            Group {activeGroupIndex + 1} of {questionGroups.length}
            {" · "}Questions {activeGroupFirstQuestion}–{activeGroupLastQuestion} of {section.questions.length}
          </p>
        </div>

        <div className="space-y-5">
          {questionGroups.map((group, groupIndex) => {
            if (groupIndex !== activeGroupIndex) return null;

            const inlineBlanks = group.questions.flatMap((question) => {
              if (
                question.questionType !== "COMPLETE_THE_WORDS" ||
                question.metadata.blankNumber === undefined ||
                question.metadata.answerPrefix === undefined
              ) return [];

              const prefix = question.metadata.answerPrefix;
              const fullAnswer = answers[question.id]?.answerText ?? "";
              const questionIndex = section.questions.indexOf(question);
              return [{
                number: question.metadata.blankNumber,
                prefix,
                value: fullAnswer.toLowerCase().startsWith(prefix.toLowerCase())
                  ? fullAnswer.slice(prefix.length)
                  : fullAnswer,
                answerLength: question.metadata.answerLength,
                disabled: !canNavigate,
                appearance: "exam" as const,
                inputId: `exam-question-${questionIndex}`,
                questionIndex: questionIndex + 1,
                markedForReview: reviewIds.includes(question.id),
                onChange: (missingLetters: string) => setQuestionAnswer(question.id, {
                  optionId: null,
                  answerText: missingLetters.trim() ? `${prefix}${missingLetters}` : null,
                }),
                onFocus: () => setQuestionIndex(questionIndex),
                onToggleReview: () => toggleReviewMark(question.id),
              }];
            });

            return (
              <section
                aria-label={group.passage?.title ?? (group.audioKey ? "Recording questions" : "Exam questions")}
                className="scroll-mt-20 space-y-3"
                id={`exam-question-group-${groupIndex}`}
                key={group.key}
              >
                {group.passage && (
                  <article className="rounded-lg border border-slate-200 bg-slate-50 p-4 sm:p-5">
                    <h2 className="font-semibold">{group.passage.title}</h2>
                    {inlineBlanks.length > 0 && (
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        Complete the missing words directly in the passage.
                      </p>
                    )}
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                      <InlinePassageBlanks content={group.passage.content} blanks={inlineBlanks} />
                    </p>
                  </article>
                )}
                {group.questions.filter((item) => !(
                  group.passage &&
                  item.questionType === "COMPLETE_THE_WORDS" &&
                  item.metadata.blankNumber !== undefined &&
                  item.metadata.answerPrefix !== undefined
                )).map((item) => {
                  const index = section.questions.indexOf(item);
                  const answer = answers[item.id] ?? { optionId: null, answerText: null };
                  const audioKey = item.audioKey ?? item.audioUrl;
                  const showAudio = Boolean(
                    audioKey && (item.audioUrl || item.audioText) && !renderedAudioKeys.has(audioKey),
                  );
                  if (showAudio && audioKey) renderedAudioKeys.add(audioKey);
                  return (
                    <ExamQuestionCard
                      key={item.id}
                      attemptId={attemptId}
                      question={item}
                      index={index}
                      answer={answer}
                      disabled={!canNavigate}
                      markedForReview={reviewIds.includes(item.id)}
                      hasBeenPlayed={Boolean(audioKey && playedAudioKeys.has(audioKey))}
                      showAudio={showAudio}
                      recordingQuestionId={recordingQuestionId}
                      localRecordingQuestionId={localRecordingQuestionId}
                      localRecordingUrl={localRecordingUrl}
                      uploading={uploading}
                      canStartRecording={!recording && !uploading && !localRecordingUrl && !busy && !transitioning && !isPaused && remainingSeconds > 0}
                      onAnswerChange={(nextAnswer) => setQuestionAnswer(item.id, nextAnswer)}
                      onFocus={() => setQuestionIndex(index)}
                      onToggleReview={() => toggleReviewMark(item.id)}
                      onMarkAudioPlayed={() => markAudioPlayed(audioKey ?? item.id)}
                      onStartRecording={() => void startRecording(item)}
                      onStopRecording={stopRecording}
                      onUploadRecording={() => void uploadRecording(item.id)}
                      onDiscardRecording={discardRecording}
                    />
                  );
                })}
              </section>
            );
          })}
        </div>

        {error && <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        <footer className="sticky bottom-0 z-20 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white/95 py-3 backdrop-blur">
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <button
              className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
              disabled={!canNavigate || activeGroupIndex === 0}
              onClick={() => void moveToGroup(activeGroupIndex - 1)}
              type="button"
            >
              Previous {groupName}
            </button>
            <p className="text-sm text-slate-600">
              {answeredCount} of {section.questions.length} answered
            </p>
            <button
              className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
              disabled={!canNavigate || activeGroupIndex >= questionGroups.length - 1}
              onClick={() => void moveToGroup(activeGroupIndex + 1)}
              type="button"
            >
              Next {groupName}
            </button>
          </div>
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            {remainingSeconds === 0 && !isPaused && !busy && !transitioning && (
              <button className="h-10 rounded-md border border-slate-200 px-4" onClick={() => void advanceSection()} type="button">
                Retry section transition
              </button>
            )}
            <button
              className="h-10 rounded-md bg-blue-600 px-5 font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              disabled={!canNavigate || !allQuestionsAnswered}
              onClick={() => setShowFinishConfirmation(true)}
              type="button"
            >
              {initialSectionNumber < 4 ? "Finish section" : "Submit exam"}
            </button>
          </div>
        </footer>
        {transitioning && <p className="mt-4 text-right text-sm text-slate-500">Loading the next section...</p>}

        {showFinishConfirmation && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <section
            aria-labelledby="finish-confirmation-title"
            aria-modal="true"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
            role="alertdialog"
          >
            <h2 className="text-lg font-semibold" id="finish-confirmation-title">
              {initialSectionNumber < 4 ? `Finish ${section.title}?` : "Submit your exam?"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {initialSectionNumber < 4
                ? "You answered every question. Once you continue, this section is locked and you cannot return to it."
                : "You answered every question. Submitting ends this attempt and you cannot return to it."}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                className="h-10 rounded-md border border-slate-200 px-4"
                disabled={busy}
                onClick={() => setShowFinishConfirmation(false)}
                type="button"
              >
                Keep reviewing
              </button>
              <button
                className="h-10 rounded-md bg-blue-600 px-4 text-white disabled:opacity-50"
                disabled={busy || !allQuestionsAnswered || !canNavigate}
                onClick={finishSection}
                type="button"
              >
                {busy ? "Saving..." : initialSectionNumber < 4 ? "Finish section" : "Submit exam"}
              </button>
            </div>
          </section>
          </div>
        )}
      </div>
    </main>
  );
}
