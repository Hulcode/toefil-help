"use client";

import { useEffect, useRef, useState } from "react";
import { Clipboard, Eye, EyeOff, Redo2, Scissors, Undo2 } from "lucide-react";

const MAX_RESPONSE_LENGTH = 20_000;

export default function EmailResponseEditor({
  id,
  value,
  onChange,
  ariaLabel = "Your email response",
  recipient,
  subject,
  disabled = false,
  required = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  recipient?: string | null;
  subject?: string | null;
  disabled?: boolean;
  required?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const history = useRef({ value, past: [] as string[], future: [] as string[] });
  const [historyAvailability, setHistoryAvailability] = useState({ canUndo: false, canRedo: false });
  const [showWordCount, setShowWordCount] = useState(true);
  const [editorError, setEditorError] = useState("");

  useEffect(() => {
    if (history.current.value !== value) {
      history.current = { value, past: [], future: [] };
      setHistoryAvailability({ canUndo: false, canRedo: false });
    }
  }, [value]);

  function updateValue(nextValue: string, selectionStart: number, selectionEnd: number) {
    const current = history.current;
    if (nextValue === current.value) return;
    current.past.push(current.value);
    if (current.past.length > 100) current.past.shift();
    current.future = [];
    current.value = nextValue;
    setHistoryAvailability({ canUndo: current.past.length > 0, canRedo: false });
    onChange(nextValue);
    setEditorError("");
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function undo() {
    const current = history.current;
    const previous = current.past.pop();
    if (previous === undefined) return;
    current.future.push(current.value);
    current.value = previous;
    setHistoryAvailability({ canUndo: current.past.length > 0, canRedo: true });
    onChange(previous);
    setEditorError("");
  }

  function redo() {
    const current = history.current;
    const next = current.future.pop();
    if (next === undefined) return;
    current.past.push(current.value);
    current.value = next;
    setHistoryAvailability({ canUndo: true, canRedo: current.future.length > 0 });
    onChange(next);
    setEditorError("");
  }

  async function cutSelection() {
    const textarea = textareaRef.current;
    if (!textarea || textarea.selectionStart === textarea.selectionEnd) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    try {
      await navigator.clipboard.writeText(value.slice(start, end));
    } catch {
      setEditorError("Clipboard access failed. Select text and use your keyboard shortcut instead.");
      return;
    }
    updateValue(`${value.slice(0, start)}${value.slice(end)}`, start, start);
  }

  async function pasteFromClipboard() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    try {
      const clipboardText = await navigator.clipboard.readText();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const availableLength = MAX_RESPONSE_LENGTH - (value.length - (end - start));
      const pastedText = clipboardText.slice(0, Math.max(0, availableLength));
      updateValue(
        `${value.slice(0, start)}${pastedText}${value.slice(end)}`,
        start + pastedText.length,
        start + pastedText.length,
      );
      if (pastedText.length < clipboardText.length) {
        setEditorError(`Only the first ${MAX_RESPONSE_LENGTH.toLocaleString()} characters fit in this response.`);
      }
    } catch {
      setEditorError("Clipboard access failed. Use your keyboard shortcut to paste instead.");
    }
  }

  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
  const buttonClassName = "h-10 rounded-lg bg-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-300 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-4">
        <p className="font-bold text-slate-900">Your Response:</p>
        <p className="mt-2 text-sm text-slate-800">
          <strong>To:</strong> {recipient?.trim() || "As described in the prompt"}
        </p>
        <p className="text-sm text-slate-800">
          <strong>Subject:</strong> {subject?.trim() || "Write an appropriate subject"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 p-3">
        <button className={buttonClassName} disabled={disabled || !value} onClick={() => void cutSelection()} type="button">
          <Scissors aria-hidden="true" className="mr-1 inline" size={15} /> Cut
        </button>
        <button className={buttonClassName} disabled={disabled} onClick={() => void pasteFromClipboard()} type="button">
          <Clipboard aria-hidden="true" className="mr-1 inline" size={15} /> Paste
        </button>
        <button className={buttonClassName} disabled={disabled || !historyAvailability.canUndo} onClick={undo} type="button">
          <Undo2 aria-hidden="true" className="mr-1 inline" size={15} /> Undo
        </button>
        <button className={buttonClassName} disabled={disabled || !historyAvailability.canRedo} onClick={redo} type="button">
          <Redo2 aria-hidden="true" className="mr-1 inline" size={15} /> Redo
        </button>
        <div className="ml-auto flex items-center gap-2 text-sm text-teal-700">
          <button
            aria-pressed={showWordCount}
            className="inline-flex items-center gap-1 font-semibold hover:text-teal-900"
            disabled={disabled}
            onClick={() => setShowWordCount((shown) => !shown)}
            type="button"
          >
            {showWordCount ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
            {showWordCount ? "Hide Word Count" : "Show Word Count"}
          </button>
          {showWordCount && <span aria-live="polite" className="min-w-5 text-right text-slate-700">{wordCount}</span>}
        </div>
      </div>

      <textarea
        aria-label={ariaLabel}
        className="min-h-72 w-full resize-y p-4 text-sm leading-6 outline-none focus:ring-2 focus:ring-inset focus:ring-teal-100 disabled:bg-slate-50"
        disabled={disabled}
        id={id}
        maxLength={MAX_RESPONSE_LENGTH}
        onChange={(event) => updateValue(event.target.value, event.target.selectionStart, event.target.selectionEnd)}
        placeholder="Write your email here..."
        ref={textareaRef}
        required={required}
        value={value}
      />
      {editorError && <p className="border-t border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700" role="alert">{editorError}</p>}
    </section>
  );
}
