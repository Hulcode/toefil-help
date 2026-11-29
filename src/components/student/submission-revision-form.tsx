"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  resubmitSpeakingSubmissionAction,
  resubmitWritingSubmissionAction,
} from "@/actions/practice/practice-actions";
import EmailResponseEditor from "./email-response-editor";
import AcademicDiscussionResponseEditor from "./academic-discussion-response-editor";

export default function SubmissionRevisionForm({
  submissionId,
  skill,
  initialResponse,
  questionType,
  prompt,
  instructions,
  emailTo,
  emailSubject,
}: {
  submissionId: string;
  skill: "Speaking" | "Writing";
  initialResponse: string | null;
  questionType?: string;
  prompt?: string;
  instructions?: string | null;
  emailTo?: string | null;
  emailSubject?: string | null;
}) {
  const router = useRouter();
  const [response, setResponse] = useState(initialResponse ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (skill === "Writing") {
        await resubmitWritingSubmissionAction(submissionId, response);
      } else {
        const fileInput = event.currentTarget.elements.namedItem("recording");
        if (!(fileInput instanceof HTMLInputElement) || !fileInput.files?.[0]) {
          throw new Error("Choose a new audio recording.");
        }
        const file = fileInput.files[0];
        if (file.size > 50 * 1024 * 1024 || (file.type && !file.type.startsWith("audio/"))) {
          throw new Error("Choose an audio file smaller than 50 MB.");
        }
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
        const formData = new FormData();
        formData.set("file", file);
        formData.set("api_key", signed.apiKey);
        formData.set("timestamp", String(signed.timestamp));
        formData.set("signature", signed.signature);
        formData.set("public_id", signed.publicId);
        formData.set("folder", "speaking-recordings");
        const upload = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/video/upload`, {
          method: "POST",
          body: formData,
        });
        if (!upload.ok) throw new Error("The audio provider could not upload this recording.");
        const asset = await upload.json() as { secure_url?: string; public_id?: string };
        if (!asset.secure_url || !asset.public_id) throw new Error("The audio provider returned an invalid recording.");
        await resubmitSpeakingSubmissionAction(submissionId, asset.secure_url, asset.public_id);
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit this revision.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-4 rounded-xl border border-orange-200 bg-orange-50/60 p-4" onSubmit={submit}>
      <h4 className="font-bold text-orange-950">Submit your revision</h4>
      {skill === "Writing" ? (
        questionType === "WRITE_AN_EMAIL" ? (
          <EmailResponseEditor
            disabled={busy}
            ariaLabel="Revised response"
            id={`revision-email-answer-${submissionId}`}
            onChange={setResponse}
            recipient={emailTo}
            subject={emailSubject}
            required
            value={response}
          />
        ) : questionType === "ACADEMIC_DISCUSSION" ? (
          <AcademicDiscussionResponseEditor
            ariaLabel="Revised response"
            disabled={busy}
            id={`revision-discussion-answer-${submissionId}`}
            instructions={instructions}
            onChange={setResponse}
            prompt={prompt ?? ""}
            required
            value={response}
          />
        ) : (
          <label className="mt-3 block text-sm font-semibold text-slate-800">
            Revised response
            <textarea
              className="mt-1 min-h-36 w-full rounded-lg border border-slate-300 bg-white p-3 font-normal"
              maxLength={20_000}
              onChange={(event) => setResponse(event.target.value)}
              required
              value={response}
            />
          </label>
        )
      ) : (
        <label className="mt-3 block text-sm font-semibold text-slate-800">
          New audio recording
          <input
            accept="audio/*"
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm font-normal"
            name="recording"
            required
            type="file"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">Audio file up to 50 MB.</span>
        </label>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
      <button
        className="mt-3 h-10 rounded-lg bg-orange-700 px-4 text-sm font-bold text-white hover:bg-orange-800 disabled:opacity-50"
        disabled={busy}
        type="submit"
      >
        {busy ? "Uploading and submitting…" : "Submit revised response"}
      </button>
    </form>
  );
}
