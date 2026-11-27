"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

type Props = {
  text: string;
  disabled: boolean;
  hasBeenPlayed: boolean;
  onMarkPlayed: () => Promise<boolean>;
};

export default function ExamSpeechPlayer({ text, disabled, hasBeenPlayed, onMarkPlayed }: Props) {
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (disabled && window.speechSynthesis?.speaking) {
      window.speechSynthesis.pause();
    }
  }, [disabled]);

  useEffect(() => () => {
    window.speechSynthesis?.cancel();
  }, []);

  async function toggleSpeech() {
    if (!("speechSynthesis" in window)) {
      setError("Speech playback is not supported in this browser.");
      return;
    }
    if (disabled || starting || finished) return;
    setError("");

    if (playing) {
      window.speechSynthesis.pause();
      setPlaying(false);
      return;
    }
    if (started && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setPlaying(true);
      return;
    }
    if (started) return;

    setStarting(true);
    try {
      if (await onMarkPlayed()) {
        setFinished(true);
        setError("This recording has already been played and cannot be replayed.");
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.92;
      utterance.onend = () => {
        setPlaying(false);
        setFinished(true);
      };
      utterance.onpause = () => setPlaying(false);
      utterance.onresume = () => setPlaying(true);
      utterance.onerror = (event) => {
        setPlaying(false);
        if (event.error !== "canceled" && event.error !== "interrupted") {
          setError("The browser could not speak this transcript.");
        }
      };
      setStarted(true);
      setPlaying(true);
      window.speechSynthesis.speak(utterance);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The transcript could not be played.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="rounded-xl border bg-muted/20 p-4">
      <div className="flex items-center gap-4">
        <button
          aria-label={playing ? "Pause spoken recording" : started ? "Resume spoken recording" : "Play spoken recording"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          disabled={disabled || starting || finished || (hasBeenPlayed && !started)}
          onClick={() => void toggleSpeech()}
          type="button"
        >
          {starting ? "…" : playing ? <Pause aria-hidden="true" size={18} /> : <Play aria-hidden="true" size={18} />}
        </button>
        <div>
          <p className="text-sm font-medium">
            {finished ? "Recording complete" : playing ? "Browser voice is speaking" : started ? "Recording paused" : "Play recording"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Spoken from the transcript using this browser&apos;s English voice.</p>
        </div>
      </div>
      {hasBeenPlayed && !started && <p className="mt-3 text-xs text-muted-foreground">This recording has already been played in this attempt.</p>}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      <span className="sr-only" aria-live="polite">{playing ? "Speech is playing" : finished ? "Speech finished" : ""}</span>
    </div>
  );
}
