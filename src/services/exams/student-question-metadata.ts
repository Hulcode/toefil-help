import { getPracticeAnswerKey } from "../practice/practice-level";

export type StudentQuestionMetadata = {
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

export function getStudentQuestionMetadata(question: {
  questionType: string;
  prompt: string;
  metadata: unknown;
  passageContent: string | null;
}): StudentQuestionMetadata {
  const record = question.metadata && typeof question.metadata === "object" && !Array.isArray(question.metadata)
    ? question.metadata as Record<string, unknown>
    : {};
  const metadata: StudentQuestionMetadata = {
    ...(Array.isArray(record.tiles) && record.tiles.every((tile) => typeof tile === "string")
      ? { tiles: record.tiles }
      : {}),
    ...(typeof record.responseTimeSec === "number" && Number.isFinite(record.responseTimeSec)
      ? { responseTimeSec: record.responseTimeSec }
      : {}),
    ...(typeof record.visualAssetUrl === "string" ? { visualAssetUrl: record.visualAssetUrl } : {}),
    ...(typeof record.visualAlt === "string" ? { visualAlt: record.visualAlt } : {}),
    ...(typeof record.emailTo === "string" ? { emailTo: record.emailTo } : {}),
    ...(typeof record.emailSubject === "string" ? { emailSubject: record.emailSubject } : {}),
  };

  if (question.questionType !== "COMPLETE_THE_WORDS" || !question.passageContent) return metadata;

  const blankNumberMatch = question.prompt.match(/blank\s+(\d+)/i);
  if (!blankNumberMatch) return metadata;
  const blankNumber = Number(blankNumberMatch[1]);
  const marker = question.passageContent.match(new RegExp(`\\[${blankNumber}\\]\\s*([A-Za-z]+)(_{2,})`));
  if (!marker) return metadata;

  const answerPrefix = marker[1];
  const answerKey = getPracticeAnswerKey(question.metadata);
  const answerLength = answerKey
    ? Math.max(0, [...answerKey].length - [...answerPrefix].length)
    : marker[2].length;

  return { ...metadata, blankNumber, answerPrefix, answerLength };
}
