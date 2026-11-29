"use client";

import ExamAudioPlayer from "./exam-audio-player";
import ExamSpeechPlayer from "./exam-speech-player";
import MultipleChoiceOptions from "@/components/student/multiple-choice-options";
import SentenceTileBuilder, { getSentenceTileIndices } from "@/components/student/sentence-tile-builder";
import EmailResponseEditor from "@/components/student/email-response-editor";
import AcademicDiscussionResponseEditor from "@/components/student/academic-discussion-response-editor";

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
  };
};

type SavedAnswer = { optionId: string | null; answerText: string | null };

export default function ExamQuestionCard({
  attemptId,
  question,
  index,
  answer,
  disabled,
  markedForReview,
  hasBeenPlayed,
  showAudio,
  recordingQuestionId,
  localRecordingQuestionId,
  localRecordingUrl,
  uploading,
  canStartRecording,
  onAnswerChange,
  onFocus,
  onToggleReview,
  onMarkAudioPlayed,
  onStartRecording,
  onStopRecording,
  onUploadRecording,
  onDiscardRecording,
}: {
  attemptId: string;
  question: Question;
  index: number;
  answer: SavedAnswer;
  disabled: boolean;
  markedForReview: boolean;
  hasBeenPlayed: boolean;
  showAudio: boolean;
  recordingQuestionId: string | null;
  localRecordingQuestionId: string | null;
  localRecordingUrl: string;
  uploading: boolean;
  canStartRecording: boolean;
  onAnswerChange: (answer: SavedAnswer) => void;
  onFocus: () => void;
  onToggleReview: () => void;
  onMarkAudioPlayed: () => Promise<boolean>;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onUploadRecording: () => void;
  onDiscardRecording: () => void;
}) {
  const audioKey = question.audioKey ?? question.audioUrl;
  const isRecording = recordingQuestionId === question.id;
  const hasLocalRecording = localRecordingQuestionId === question.id;
  const tiles = question.metadata.tiles ?? [];
  const selectedTileIndices = getSentenceTileIndices(tiles, answer.answerText);

  return (
    <article
      aria-labelledby={`exam-question-title-${index}`}
      className="scroll-mt-24 rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
      id={`exam-question-${index}`}
      onFocusCapture={onFocus}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <span className="font-medium text-slate-900">Question {index + 1}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wide">{question.questionType.replaceAll("_", " ")}</span>
          <button
            className={`rounded-md border px-3 py-1.5 text-xs ${
              markedForReview ? "border-amber-500 bg-amber-50 text-amber-900" : "border-slate-200 bg-white text-slate-700"
            }`}
            disabled={disabled}
            onClick={onToggleReview}
            type="button"
          >
            {markedForReview ? "Marked for review" : "Mark for review"}
          </button>
        </div>
      </div>

      {(question.audioUrl || question.audioText) && audioKey && showAudio && (
        <div className="mb-6">
          <p className="mb-2 text-sm font-medium text-slate-700">
            Listen to the recording. The transcript is not shown during the test.
          </p>
          {question.audioUrl ? (
            <ExamAudioPlayer
              key={audioKey}
              attemptId={attemptId}
              audioKey={audioKey}
              audioUrl={question.audioUrl}
              disabled={disabled}
              hasBeenPlayed={hasBeenPlayed}
              onMarkPlayed={onMarkAudioPlayed}
            />
          ) : question.audioText ? (
            <ExamSpeechPlayer
              key={audioKey}
              disabled={disabled}
              hasBeenPlayed={hasBeenPlayed}
              onMarkPlayed={onMarkAudioPlayed}
              text={question.audioText}
            />
          ) : null}
        </div>
      )}

      {question.metadata.visualAssetUrl && (
        <div className="mb-5 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="h-auto w-full"
            src={question.metadata.visualAssetUrl}
            alt={question.metadata.visualAlt ?? "Question visual"}
          />
        </div>
      )}

      {question.questionType !== "ACADEMIC_DISCUSSION" && (
        <>
          <h2 className="whitespace-pre-line text-lg font-semibold leading-7" id={`exam-question-title-${index}`}>
            {question.prompt}
          </h2>
          {question.instructions && <p className="mt-2 text-sm text-slate-600">{question.instructions}</p>}
        </>
      )}

      {question.options.length > 0 && (
        <MultipleChoiceOptions
          disabled={disabled}
          legend={`Answer choices for question ${index + 1}`}
          name={question.id}
          onChange={(optionId) => onAnswerChange({ optionId, answerText: null })}
          options={question.options}
          selectedOptionId={answer.optionId ?? ""}
          variant="exam"
        />
      )}

      {!question.options.length && question.questionType === "BUILD_A_SENTENCE" && (
        <SentenceTileBuilder
          disabled={disabled}
          marginTop="mt-5"
          onSelectionChange={(nextTileIndices) => onAnswerChange({
            optionId: null,
            answerText: nextTileIndices.map((tileIndex) => tiles[tileIndex]).join(" ") || null,
          })}
          selectedTileIndices={selectedTileIndices}
          tiles={tiles}
        />
      )}

      {!question.options.length && question.skill === "WRITING" && question.questionType === "WRITE_AN_EMAIL" && (
        <EmailResponseEditor
          disabled={disabled}
          id={`exam-email-answer-${question.id}`}
          onChange={(answerText) => onAnswerChange({ optionId: null, answerText })}
          recipient={question.metadata.emailTo}
          subject={question.metadata.emailSubject}
          value={answer.answerText ?? ""}
        />
      )}

      {!question.options.length && question.skill === "WRITING" && question.questionType === "ACADEMIC_DISCUSSION" && (
        <AcademicDiscussionResponseEditor
          disabled={disabled}
          id={`exam-discussion-answer-${question.id}`}
          instructions={question.instructions}
          onChange={(answerText) => onAnswerChange({ optionId: null, answerText })}
          prompt={question.prompt}
          titleId={`exam-question-title-${index}`}
          value={answer.answerText ?? ""}
        />
      )}

      {!question.options.length &&
        question.skill !== "SPEAKING" &&
        question.questionType !== "BUILD_A_SENTENCE" &&
        !(question.skill === "WRITING" && question.questionType === "WRITE_AN_EMAIL") &&
        !(question.skill === "WRITING" && question.questionType === "ACADEMIC_DISCUSSION") &&
        question.questionType !== "COMPLETE_THE_WORDS" && (
        <textarea
          className="mt-5 min-h-40 w-full rounded-lg border border-slate-200 bg-white p-3"
          disabled={disabled}
          onChange={(event) => onAnswerChange({ optionId: null, answerText: event.target.value })}
          placeholder="Write your response..."
          value={answer.answerText ?? ""}
        />
      )}

      {question.skill === "SPEAKING" && (
        <div className="mt-5 space-y-3">
          {(question.audioUrl || question.audioText) && (
            <p className="text-sm text-slate-600">Listen once, then record your spoken response.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {!isRecording && (
              <button
                className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
                disabled={!canStartRecording}
                onClick={onStartRecording}
                type="button"
              >
                Start recording
              </button>
            )}
            {isRecording && (
              <button
                className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
                onClick={onStopRecording}
                type="button"
              >
                Stop recording
              </button>
            )}
            {hasLocalRecording && !isRecording && (
              <>
                <button
                  className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
                  disabled={uploading}
                  onClick={onUploadRecording}
                  type="button"
                >
                  {uploading ? "Uploading..." : "Upload recording"}
                </button>
                <button
                  className="h-10 rounded-md border border-slate-200 px-4 disabled:opacity-50"
                  disabled={uploading}
                  onClick={onDiscardRecording}
                  type="button"
                >
                  Discard recording
                </button>
              </>
            )}
          </div>
          {hasLocalRecording && localRecordingUrl && <audio className="w-full" controls src={localRecordingUrl} />}
          {answer.answerText?.startsWith("https://") && (
            <p className="text-sm text-emerald-700">Recording uploaded and ready to submit.</p>
          )}
          {hasLocalRecording && (
            <p className="text-xs text-slate-500">Upload or discard this recording before continuing.</p>
          )}
        </div>
      )}
    </article>
  );
}
