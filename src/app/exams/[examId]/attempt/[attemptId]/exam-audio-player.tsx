"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

type Props = {
  attemptId: string;
  audioKey: string;
  audioUrl: string;
  disabled: boolean;
  hasBeenPlayed: boolean;
  onMarkPlayed: () => Promise<boolean>;
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export default function ExamAudioPlayer({
  attemptId,
  audioKey,
  audioUrl,
  disabled,
  hasBeenPlayed,
  onMarkPlayed,
}: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastStoredAtRef = useRef(0);
  const storageKey = `exam-audio-progress:${attemptId}:${audioKey}`;
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [starting, setStarting] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (disabled) audioRef.current?.pause();
  }, [disabled]);

  function readProgress() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        typeof (parsed as { currentTime?: unknown }).currentTime !== "number" ||
        !Number.isFinite((parsed as { currentTime: number }).currentTime) ||
        (parsed as { currentTime: number }).currentTime < 0 ||
        typeof (parsed as { finished?: unknown }).finished !== "boolean"
      ) {
        return null;
      }
      return parsed as { currentTime: number; finished: boolean };
    } catch {
      setError("Saved audio progress could not be read in this browser.");
      return null;
    }
  }

  function saveProgress(audio: HTMLAudioElement, isFinished = audio.ended, force = false) {
    if (!force && Date.now() - lastStoredAtRef.current < 1_000) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        currentTime: audio.currentTime,
        finished: isFinished,
      }));
      lastStoredAtRef.current = Date.now();
    } catch {
      setError("Audio progress could not be saved in this browser.");
    }
  }

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || disabled || starting || finished) return;
    setError("");

    if (!audio.paused) {
      audio.pause();
      return;
    }

    setStarting(true);
    try {
      let progress = started ? null : readProgress();
      let alreadyPlayed = hasBeenPlayed;
      if (!started && !alreadyPlayed) {
        alreadyPlayed = await onMarkPlayed();
        if (alreadyPlayed) progress = readProgress();
      }
      if (!started && alreadyPlayed) {
        if (!progress || progress.finished || progress.currentTime <= 0) {
          setFinished(true);
          setError("This recording has already been played and cannot be replayed.");
          return;
        }
        audio.currentTime = Math.min(
          progress.currentTime,
          Number.isFinite(audio.duration) ? audio.duration : progress.currentTime,
        );
      }
      setStarted(true);
      await audio.play();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Audio could not be played.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="rounded-xl border bg-muted/20 p-4">
      <audio
        aria-hidden="true"
        className="hidden"
        onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
        onEnded={(event) => {
          setPlaying(false);
          setFinished(true);
          setCurrentTime(event.currentTarget.currentTime);
          saveProgress(event.currentTarget, true, true);
        }}
        onPause={(event) => {
          setPlaying(false);
          setCurrentTime(event.currentTarget.currentTime);
          if (started) saveProgress(event.currentTarget, event.currentTarget.ended, true);
        }}
        onPlay={() => setPlaying(true)}
        onTimeUpdate={(event) => {
          setCurrentTime(event.currentTarget.currentTime);
          if (started) saveProgress(event.currentTarget, event.currentTarget.ended);
        }}
        preload="metadata"
        ref={audioRef}
        src={audioUrl}
        tabIndex={-1}
      />
      <div className="flex items-center gap-4">
        <button
          aria-label={playing ? "Pause recording" : started || hasBeenPlayed ? "Continue recording" : "Play recording"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || starting || finished}
          onClick={() => void togglePlayback()}
          type="button"
        >
          {starting ? "…" : playing ? <Pause aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm">
            <span className="font-medium">
              {finished ? "Recording complete" : playing ? "Now playing" : started || hasBeenPlayed ? "Continue recording" : "Play recording"}
            </span>
            <span className="font-mono text-xs text-muted-foreground" aria-live="off">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
          <div
            aria-label="Audio playback progress"
            aria-valuemax={duration || 0}
            aria-valuemin={0}
            aria-valuenow={currentTime}
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
            />
          </div>
          {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Each recording can be heard once. You may pause and continue; replay and seeking are disabled.</p>
    </div>
  );
}
