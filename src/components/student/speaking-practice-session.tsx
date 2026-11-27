"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Mic2, RotateCcw, Volume2 } from "lucide-react";
import {
  saveSpeakingPracticeDraftAction,
  submitSpeakingPracticeSetAction,
} from "@/actions/practice/practice-actions";
import { splitPracticeQuestions } from "@/services/practice/practice-sets";
import BrowserSpeechButton from "./browser-speech-button";
import PracticeSetPicker from "./practice-set-picker";
import PracticeSelfRating from "./practice-self-rating";

type SpeakingQuestion = {
  id: string;
  prompt: string;
  instructions: string;
  questionType: string;
  responseTimeSec: number;
  promptAudioUrl: string | null;
  promptAudioText: string | null;
  visualAssetUrl: string | null;
  visualAlt: string | null;
};

type SpeakingResult = {
  questionId: string;
  submissionId: string;
  selfRating: number | null;
  prompt: string;
  sampleResponse: string;
  answerGuidance: string | null;
  sampleAudioUrl: string | null;
};

type RecordedAnswer = {
  url: string;
  publicId: string | null;
  saved: boolean;
  blob?: Blob;
};

function SpeakingPracticeSet({
  questions,
  initialSessionId,
  initialRecordings,
  onBusyChange,
}: {
  questions: SpeakingQuestion[];
  initialSessionId: string;
  initialRecordings: Record<string, RecordedAnswer>;
  onBusyChange: (busy: boolean) => void;
}) {
  const [practiceSessionId, setPracticeSessionId] = useState(initialSessionId);
  const [recordings, setRecordings] = useState<Record<string, RecordedAnswer>>(initialRecordings);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [uploadingQuestionId, setUploadingQuestionId] = useState<string | null>(null);
  const [results, setResults] = useState<SpeakingResult[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const activeQuestionRef = useRef<string | null>(null);
  const recordingsRef = useRef<Record<string, RecordedAnswer>>({});

  const answeredCount = questions.filter((question) => recordings[question.id]?.saved).length;

  useEffect(() => {
    recordingsRef.current = recordings;
  }, [recordings]);

  useEffect(() => {
    onBusyChange(Boolean(activeQuestionId || uploadingQuestionId));
  }, [activeQuestionId, onBusyChange, uploadingQuestionId]);

  useEffect(() => () => {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") recorder.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    window.speechSynthesis?.cancel();
    Object.values(recordingsRef.current).forEach(({ url }) => {
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    });
  }, []);

  async function uploadRecording(questionId: string, blob: Blob, previewUrl: string) {
    setUploadingQuestionId(questionId);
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

      const form = new FormData();
      form.set("file", blob, "speaking-practice-response.webm");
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
      const asset = await upload.json() as { secure_url?: string; public_id?: string };
      if (!asset.secure_url || !asset.public_id) throw new Error("The audio provider returned an invalid recording.");

      await saveSpeakingPracticeDraftAction(
        practiceSessionId,
        questionId,
        asset.secure_url,
        asset.public_id,
      );
      if (previewUrl.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
      const saved = { url: asset.secure_url, publicId: asset.public_id, saved: true };
      recordingsRef.current = { ...recordingsRef.current, [questionId]: saved };
      setRecordings((current) => ({ ...current, [questionId]: saved }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save your recording. Retry the upload.");
    } finally {
      setUploadingQuestionId(null);
    }
  }

  async function startRecording(question: SpeakingQuestion) {
    if (activeQuestionId || uploadingQuestionId) return;
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw new Error("Audio recording is not supported in this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      activeQuestionRef.current = question.id;
      setActiveQuestionId(question.id);
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setError("The recording stopped because of an audio error. Please try again.");
      };
      recorder.onstop = () => {
        const stoppedQuestionId = activeQuestionRef.current;
        const currentStream = streamRef.current;
        currentStream?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        activeQuestionRef.current = null;
        setActiveQuestionId(null);
        if (stoppedQuestionId && chunksRef.current.length) {
          const previous = recordingsRef.current[stoppedQuestionId];
          if (previous?.url.startsWith("blob:")) URL.revokeObjectURL(previous.url);
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
          const answer = {
            url: URL.createObjectURL(blob),
            publicId: null,
            saved: false,
            blob,
          };
          recordingsRef.current = { ...recordingsRef.current, [stoppedQuestionId]: answer };
          setRecordings((current) => ({ ...current, [stoppedQuestionId]: answer }));
          void uploadRecording(stoppedQuestionId, blob, answer.url);
        }
      };
      recorder.start();
      window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, question.responseTimeSec * 1000);
    } catch (caught) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setActiveQuestionId(null);
      setError(caught instanceof Error ? caught.message : "Could not access the microphone.");
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  function playSample(result: SpeakingResult) {
    if (!("speechSynthesis" in window)) {
      setError("Sample audio playback is not supported in this browser. The sample answer text is still available.");
      return;
    }
    setError("");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(result.sampleResponse);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    window.speechSynthesis.speak(utterance);
  }

  async function submitSet() {
    if (submitting || activeQuestionId) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await submitSpeakingPracticeSetAction(
        practiceSessionId,
        questions.map((question) => question.id),
      );
      setResults(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit this speaking set. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!questions.length) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
        No speaking questions are available yet.
      </p>
    );
  }

  if (results) {
    return (
      <section aria-label="Speaking model answers" className="space-y-5">
        <div className="rounded-2xl bg-[#08264a] p-6 text-white sm:p-8">
          <p className="text-sm font-semibold text-cyan-200">Speaking set complete</p>
          <h2 className="mt-2 text-2xl font-extrabold">Compare and mark your speaking</h2>
          <p className="mt-2 text-sm text-slate-300">
            Listen to each model answer, compare it with your recording, and give yourself an unofficial 0–4 mark. Speech is not automatically graded; instructor feedback is separate and will appear in{" "}
            <Link className="font-semibold underline" href="/practice/feedback">My feedback</Link>.
          </p>
        </div>
        <ol className="space-y-4">
          {results.map((result, index) => {
            const recording = recordings[result.questionId];
            return (
              <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={result.questionId}>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
                <h3 className="mt-2 font-semibold leading-6 text-slate-900">{result.prompt}</h3>
                {recording ? (
                  <div className="mt-4">
                    <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Your recording</p>
                    <audio aria-label={`Your answer to question ${index + 1}`} className="w-full" controls src={recording.url} />
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">No response recorded.</p>
                )}
                {result.sampleAudioUrl ? (
                  <div className="mt-4 rounded-xl bg-emerald-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Model recording</p>
                    <audio aria-label={`Model answer to question ${index + 1}`} className="mt-2 w-full" controls src={result.sampleAudioUrl} />
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-emerald-950">{result.sampleResponse}</p>
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl bg-emerald-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Model answer audio · generated in your browser</p>
                    <button
                      className="mt-2 inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800"
                      onClick={() => playSample(result)}
                      type="button"
                    >
                      <Volume2 size={16} /> Play model answer
                    </button>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-emerald-950">{result.sampleResponse}</p>
                  </div>
                )}
                {result.answerGuidance && <p className="mt-3 text-sm leading-6 text-slate-600"><strong>Self-review:</strong> {result.answerGuidance}</p>}
                <PracticeSelfRating
                  initialRating={result.selfRating}
                  skill="SPEAKING"
                  submissionId={result.submissionId}
                />
              </li>
            );
          })}
        </ol>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          onClick={() => {
            Object.values(recordingsRef.current).forEach(({ url }) => {
              if (url.startsWith("blob:")) URL.revokeObjectURL(url);
            });
            recordingsRef.current = {};
            setRecordings({});
            setResults(null);
            setPracticeSessionId(window.crypto.randomUUID());
            setError("");
          }}
          type="button"
        >
          <RotateCcw size={16} /> Start another set
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Speaking practice questions" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="font-bold text-slate-900">Speaking practice set</h2>
          <p className="mt-1 text-sm text-slate-600">{questions.length} questions · recordings save automatically</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{answeredCount} / {questions.length} saved</span>
      </div>

      <ol className="space-y-4">
        {questions.map((question, index) => (
          <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={question.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Question {index + 1}</p>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {question.questionType === "LISTEN_AND_REPEAT" ? "Listen and repeat" : "Speaking response"}
              </span>
            </div>
            <h3 className="mt-3 font-semibold leading-6 text-slate-900">{question.prompt}</h3>
            {question.instructions && <p className="mt-2 text-sm leading-6 text-slate-600">{question.instructions}</p>}
            {question.promptAudioUrl && (
              <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-800">Listen to the prompt</p>
                <audio aria-label={`Audio prompt for question ${index + 1}`} className="mt-2 w-full" controls src={question.promptAudioUrl} />
              </div>
            )}
            {!question.promptAudioUrl && question.promptAudioText && (
              <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/60 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-teal-800">Listen to the prompt · generated in your browser</p>
                <BrowserSpeechButton label="Play prompt" text={question.promptAudioText} />
              </div>
            )}
            {question.visualAssetUrl && (
              <div
                aria-label={question.visualAlt ?? "Speaking prompt visual"}
                className="mt-4 h-56 rounded-xl border border-slate-200 bg-white bg-contain bg-center bg-no-repeat sm:h-72"
                role="img"
                style={{ backgroundImage: `url("${question.visualAssetUrl}")` }}
              />
            )}
            {question.questionType === "LISTEN_AND_REPEAT" && (
              <p className="mt-3 text-sm text-slate-600">After listening, record yourself repeating the sentence. The original recording will be available again with the model answers.</p>
            )}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-700">
                  Response time: {question.responseTimeSec} seconds
                  {activeQuestionId === question.id && <span className="ml-2 text-red-600">Recording now…</span>}
                </p>
                {activeQuestionId === question.id ? (
                  <button
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-red-600 px-3 text-sm font-bold text-white hover:bg-red-700"
                    onClick={stopRecording}
                    type="button"
                  >
                    Stop recording
                  </button>
                ) : (
                  <button
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    disabled={Boolean(activeQuestionId) || Boolean(uploadingQuestionId) || submitting}
                    onClick={() => void startRecording(question)}
                    type="button"
                  >
                    <Mic2 size={16} /> {recordings[question.id] ? "Record again" : "Record answer"}
                  </button>
                )}
              </div>
              {recordings[question.id] && (
                <>
                  <audio aria-label={`Listen to your answer for question ${index + 1}`} className="mt-3 w-full" controls src={recordings[question.id].url} />
                  <p className={`mt-2 text-xs ${recordings[question.id].saved ? "text-emerald-700" : "text-amber-700"}`} aria-live="polite">
                    {uploadingQuestionId === question.id
                      ? "Saving recording…"
                      : recordings[question.id].saved
                        ? "Recording saved."
                        : "Recording not saved yet."}
                    {!recordings[question.id].saved && recordings[question.id].blob && uploadingQuestionId !== question.id && (
                      <button
                        className="ml-2 font-semibold underline"
                        onClick={() => {
                          const recording = recordings[question.id];
                          if (recording?.blob) void uploadRecording(question.id, recording.blob, recording.url);
                        }}
                        type="button"
                      >
                        Retry upload
                      </button>
                    )}
                  </p>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-600">
          {uploadingQuestionId ? "Uploading a recording…" : "Recordings are uploaded and sent to your instructor when submitted."}
        </p>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          disabled={submitting || Boolean(activeQuestionId) || Boolean(uploadingQuestionId) || answeredCount !== questions.length}
          onClick={() => void submitSet()}
          type="button"
        >
          {submitting ? "Loading model answers..." : answeredCount === questions.length
            ? "Submit set & see model answers"
            : `Record all ${questions.length} answers to continue`} <Check size={16} />
        </button>
      </div>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
    </section>
  );
}

export default function SpeakingPracticeSession({
  questions,
  initialSessionIds,
  initialRecordings,
}: {
  questions: SpeakingQuestion[];
  initialSessionIds: string[];
  initialRecordings: Record<string, RecordedAnswer>;
}) {
  const questionSets = splitPracticeQuestions(questions);
  const [activeSetIndex, setActiveSetIndex] = useState<number | null>(null);
  const [busySetIndex, setBusySetIndex] = useState<number | null>(null);
  const handleBusyChange = useCallback((index: number, busy: boolean) => {
    setBusySetIndex((current) => {
      if (busy) return index;
      return current === index ? null : current;
    });
  }, []);

  return (
    <section aria-label="Speaking practice sets" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="font-bold text-slate-900">Choose a speaking set</h2>
        <p className="mt-1 text-sm text-slate-600">
          {questions.length} questions across {questionSets.length} sets. Each set has up to 25 questions; recordings save automatically.
        </p>
        {busySetIndex !== null && (
          <p className="mt-2 text-sm font-medium text-amber-700" role="status">
            Finish or save the active recording before switching sets.
          </p>
        )}
      </div>
      <PracticeSetPicker
        activeSetIndex={activeSetIndex}
        counts={questionSets.map((set) => set.length)}
        disabled={busySetIndex !== null}
        onSelect={setActiveSetIndex}
        skill="Speaking"
      />
      {questionSets.map((set, index) => {
        const setRecordings = Object.fromEntries(set.flatMap((question) =>
          initialRecordings[question.id] ? [[question.id, initialRecordings[question.id]]] : [],
        ));
        const sessionId = initialSessionIds[index];
        return (
          <div hidden={activeSetIndex !== index} key={`${sessionId}-speaking-set-${index + 1}`}>
            <SpeakingPracticeSet
              initialRecordings={setRecordings}
              initialSessionId={sessionId}
              onBusyChange={(busy) => handleBusyChange(index, busy)}
              questions={set}
            />
          </div>
        );
      })}
    </section>
  );
}
