"use client";

import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";

export default function BrowserSpeechButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  function toggleSpeech() {
    if (!("speechSynthesis" in window)) {
      setError("Audio playback is not supported in this browser.");
      return;
    }

    setError("");
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const spokenText = text.split("\n").map((line) => line.replace(/^[^:]+:\s*/, "")).join("\n");
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => {
      setSpeaking(false);
      setError("The browser could not play this recording.");
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  }

  return (
    <div>
      <button
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 text-sm font-semibold text-teal-800 hover:bg-teal-100"
        onClick={toggleSpeech}
        type="button"
      >
        {speaking ? <Square size={15} /> : <Volume2 size={16} />}
        {speaking ? "Stop playback" : label}
      </button>
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
