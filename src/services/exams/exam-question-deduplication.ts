import { createHash } from "node:crypto";
import type { FullExamImport } from "@/lib/validation/full-exam-import";

type StoredQuestionForFingerprint = {
  skill: string;
  questionType: string;
  prompt: string;
  instructions: string | null;
  options: Array<{ id: string; text: string; position: number }>;
  correctAnswerId: string | null;
  metadata: unknown;
  readingPassage: { content: string } | null;
  listeningScript: { transcript: string } | null;
};

function normalizeText(value: string | null | undefined) {
  return (value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

function getMetadataString(metadata: unknown, key: string) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return "";
  const value = Reflect.get(metadata, key);
  return typeof value === "string" ? value : "";
}

function getMetadataStringArray(metadata: unknown, key: string) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return [];
  const value = Reflect.get(metadata, key);
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function fingerprintContent(question: {
  skill: string;
  questionType: string;
  prompt: string;
  instructions?: string | null;
  optionTexts?: string[];
  correctAnswer?: string | null;
  answerKey?: string;
  tiles?: string[];
  readingPassage?: string;
  listeningTranscript?: string;
}) {
  const content = {
    skill: question.skill,
    questionType: question.questionType,
    prompt: normalizeText(question.prompt),
    instructions: normalizeText(question.instructions),
    options: (question.optionTexts ?? []).map(normalizeText).sort(),
    correctAnswer: normalizeText(question.correctAnswer),
    answerKey: normalizeText(question.answerKey),
    tiles: (question.tiles ?? []).map(normalizeText).sort(),
    readingPassage: normalizeText(question.readingPassage),
    listeningTranscript: normalizeText(question.listeningTranscript),
  };
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

export function fingerprintStoredQuestion(question: StoredQuestionForFingerprint) {
  const correctAnswer = question.options.find((option) => option.id === question.correctAnswerId)?.text ?? "";
  return fingerprintContent({
    skill: question.skill,
    questionType: question.questionType,
    prompt: question.prompt,
    instructions: question.instructions,
    optionTexts: question.options.map((option) => option.text),
    correctAnswer,
    answerKey: getMetadataString(question.metadata, "answerKey"),
    tiles: getMetadataStringArray(question.metadata, "tiles"),
    readingPassage: question.readingPassage?.content,
    listeningTranscript: question.listeningScript?.transcript,
  });
}

export function fingerprintImportedQuestion(
  exam: FullExamImport,
  section: FullExamImport["sections"][number],
  question: FullExamImport["sections"][number]["questions"][number],
) {
  const passageContent = question.readingPassageRef
    ? exam.readingPassages.find((passage) => passage.ref === question.readingPassageRef)?.content
    : undefined;
  const listeningTranscript = question.listeningScriptRef
    ? exam.listeningScripts.find((script) => script.ref === question.listeningScriptRef)?.transcript
    : undefined;

  return fingerprintContent({
    skill: section.skill,
    questionType: question.questionType,
    prompt: question.prompt,
    instructions: question.instructions,
    optionTexts: question.options?.map((option) => option.text),
    correctAnswer: question.correctOptionPosition
      ? question.options?.[question.correctOptionPosition - 1]?.text
      : null,
    answerKey: question.metadata.answerKey,
    tiles: question.metadata.tiles,
    readingPassage: passageContent,
    listeningTranscript,
  });
}

export function removeDuplicateImportedQuestions(
  exam: FullExamImport,
  existingFingerprints: Iterable<string>,
) {
  const seen = new Set(existingFingerprints);
  let duplicateCount = 0;
  const sections = exam.sections.map((section) => ({
    ...section,
    questions: section.questions.filter((question) => {
      const fingerprint = fingerprintImportedQuestion(exam, section, question);
      if (seen.has(fingerprint)) {
        duplicateCount++;
        return false;
      }
      seen.add(fingerprint);
      return true;
    }),
  }));
  const uniqueExam: FullExamImport = { ...exam, sections };
  const questionCount = sections.reduce((total, section) => total + section.questions.length, 0);

  return { exam: uniqueExam, duplicateCount, questionCount };
}
