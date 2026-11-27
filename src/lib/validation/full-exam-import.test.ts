import { describe, expect, it } from "vitest";
import { TOEFL_PRACTICE_QUESTION_COUNTS, TOEFL_PRACTICE_SECTIONS } from "../../services/exams/toefl-blueprint";
import {
  fingerprintImportedQuestion,
  fingerprintStoredQuestion,
  removeDuplicateImportedQuestions,
} from "../../services/exams/exam-question-deduplication";
import { buildFullExamPracticeCopies } from "../../services/exams/full-exam-practice-copies";
import { fullExamImportSchema } from "./full-exam-import";

function createValidExam() {
  const completeWordAnswers = [
    ["ca", "caring"],
    ["co", "cooperation"],
    ["res", "resilience"],
    ["cur", "curiosity"],
    ["con", "confidence"],
    ["cre", "creativity"],
    ["pat", "patience"],
    ["resp", "responsibility"],
    ["em", "empathy"],
    ["ind", "independence"],
  ] as const;
  const completeWordPassage = completeWordAnswers
    .map(([prefix, answer], index) => `[${index + 1}]${prefix}${"_".repeat(answer.length - prefix.length)}`)
    .join(" ");
  const readingQuestionTypes = [
    ...Array.from({ length: 10 }, () => "COMPLETE_THE_WORDS"),
    ...Array.from({ length: 10 }, () => "READ_IN_DAILY_LIFE"),
    ...Array.from({ length: 30 }, () => "READ_ACADEMIC_PASSAGE"),
  ] as const;

  return {
    title: "Test TOEFL Exam",
    description: "Test exam",
    readingPassages: [
      { ref: "RP1", title: "Reading with inline blanks", content: `A short passage: ${completeWordPassage}.` },
      { ref: "RP2", title: "Other reading", content: "A short reading passage." },
    ],
    listeningScripts: [{ ref: "LS1", title: "Audio text", transcript: "Speaker: A short spoken script.", durationSec: 90 }],
    sections: TOEFL_PRACTICE_SECTIONS.map((section) => {
      const requiredTypes = section.taskTypes;
      const count = TOEFL_PRACTICE_QUESTION_COUNTS[section.skill];
      return {
        skill: section.skill,
        questions: Array.from({ length: count }, (_, index) => {
          const questionType = section.skill === "READING"
            ? readingQuestionTypes[index]
            : requiredTypes[index] ?? requiredTypes[0];
          const base = {
            prompt: questionType === "COMPLETE_THE_WORDS"
              ? `Type the complete word for blank ${index + 1}.`
              : `Question ${section.skill} ${index + 1}`,
            questionType,
            difficulty: "MEDIUM",
          };
          if (section.skill === "READING") {
            if (questionType === "COMPLETE_THE_WORDS") {
              return {
                ...base,
                readingPassageRef: "RP1",
                metadata: { answerKey: completeWordAnswers[index][1] },
              };
            }
            return {
              ...base,
              readingPassageRef: "RP2",
              options: [{ text: "A" }, { text: "B" }],
              correctOptionPosition: 1,
            };
          }
          if (section.skill === "LISTENING") {
            return { ...base, listeningScriptRef: "LS1", options: [{ text: "A" }, { text: "B" }], correctOptionPosition: 1 };
          }
          if (questionType === "BUILD_A_SENTENCE") {
            return { ...base, metadata: { answerKey: "A sentence.", tiles: ["A", "sentence."] } };
          }
          return {
            ...base,
            ...(questionType === "LISTEN_AND_REPEAT" ? { listeningScriptRef: "LS1" } : {}),
            metadata: { sampleResponse: "An example response." },
          };
        }),
      };
    }),
  };
}

describe("fullExamImportSchema", () => {
  it("accepts a complete exam with all required sections and linked text assets", () => {
    expect(fullExamImportSchema.safeParse(createValidExam()).success).toBe(true);
  });

  it("rejects incomplete exams and unresolved listening script refs", () => {
    const incompleteExam = createValidExam();
    incompleteExam.sections[0].questions.pop();
    expect(fullExamImportSchema.safeParse(incompleteExam).success).toBe(false);

    const missingScript = createValidExam();
    Object.assign(missingScript.sections[1].questions[0], { listeningScriptRef: "missing" });
    expect(fullExamImportSchema.safeParse(missingScript).success).toBe(false);
  });

  it("requires complete-the-words items to match numbered inline passage blanks", () => {
    const missingMarker = createValidExam();
    missingMarker.readingPassages[0].content = "A short passage without the blank.";
    expect(fullExamImportSchema.safeParse(missingMarker).success).toBe(false);

    const mismatchedAnswer = createValidExam();
    Object.assign(mismatchedAnswer.sections[0].questions[0], { metadata: { answerKey: "different" } });
    expect(fullExamImportSchema.safeParse(mismatchedAnswer).success).toBe(false);

    const multipleChoiceBlank = createValidExam();
    Object.assign(multipleChoiceBlank.sections[0].questions[0], {
      options: [{ text: "A" }, { text: "B" }],
      correctOptionPosition: 1,
    });
    expect(fullExamImportSchema.safeParse(multipleChoiceBlank).success).toBe(false);
  });

  it("defaults missing script durations and normalizes string evaluation criteria", () => {
    const exam = createValidExam();
    const importInput = {
      ...exam,
      listeningScripts: exam.listeningScripts.map((script) => ({
        ref: script.ref,
        title: script.title,
        transcript: script.transcript,
      })),
    };
    Object.assign(importInput.sections[2].questions[1], {
      metadata: {
        sampleResponse: "An example response.",
        evaluationCriteria: "Organization, clarity, and language accuracy.",
      },
    });

    const parsed = fullExamImportSchema.safeParse(importInput);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.listeningScripts[0].durationSec).toBe(90);
      expect(parsed.data.sections[2].questions[1].metadata.evaluationCriteria).toEqual([
        "Organization, clarity, and language accuracy.",
      ]);
    }
  });

  it("creates independent practice copies for every exam section and remaps their answer assets", () => {
    const exam = fullExamImportSchema.parse(createValidExam());
    let nextId = 0;
    const copies = buildFullExamPracticeCopies(exam, () => `practice-copy-${++nextId}`);
    const countBySkill = Object.fromEntries(
      TOEFL_PRACTICE_SECTIONS.map(({ skill }) => [
        skill,
        copies.questions.filter((question) => question.skill === skill).length,
      ]),
    );

    expect(countBySkill).toEqual(TOEFL_PRACTICE_QUESTION_COUNTS);
    expect(copies.questions).toHaveLength(120);
    expect(copies.questions.every((question) => question.scope === "PRACTICE_ONLY")).toBe(true);
    expect(new Set(copies.questions.map((question) => question.id)).size).toBe(120);

    const readingQuestion = copies.questions.find((question) => question.skill === "READING");
    expect(copies.passages.some((passage) => passage.id === readingQuestion?.readingPassageId)).toBe(true);
    expect(readingQuestion?.readingPassageId).not.toBe("RP1");

    const listeningQuestion = copies.questions.find((question) => question.skill === "LISTENING");
    expect(copies.scripts.some((script) => script.id === listeningQuestion?.listeningScriptId)).toBe(true);
    expect(listeningQuestion?.listeningScriptId).not.toBe("LS1");

    const multipleChoiceQuestion = copies.questions.find((question) => question.questionType === "READ_IN_DAILY_LIFE");
    expect(copies.options.some((option) =>
      option.questionId === multipleChoiceQuestion?.id &&
      option.id === multipleChoiceQuestion.correctAnswerId,
    )).toBe(true);
  });

  it("recognizes a previously imported question and skips the same full upload", () => {
    const exam = fullExamImportSchema.parse(createValidExam());
    const section = exam.sections[0];
    const question = section.questions[10];
    const optionIds = question.options?.map((_, index) => `option-${index + 1}`) ?? [];
    const correctAnswerId = question.correctOptionPosition
      ? optionIds[question.correctOptionPosition - 1]
      : null;
    const storedFingerprint = fingerprintStoredQuestion({
      skill: section.skill,
      questionType: question.questionType,
      prompt: question.prompt,
      instructions: question.instructions ?? null,
      options: (question.options ?? []).map((option, index) => ({
        id: optionIds[index],
        text: option.text,
        position: index + 1,
      })),
      correctAnswerId,
      metadata: question.metadata,
      readingPassage: {
        content: exam.readingPassages.find((passage) => passage.ref === question.readingPassageRef)!.content,
      },
      listeningScript: null,
    });

    expect(storedFingerprint).toBe(fingerprintImportedQuestion(exam, section, question));

    const existingFingerprints = exam.sections.flatMap((examSection) =>
      examSection.questions.map((examQuestion) =>
        fingerprintImportedQuestion(exam, examSection, examQuestion),
      ),
    );
    const result = removeDuplicateImportedQuestions(exam, existingFingerprints);
    expect(result.duplicateCount).toBe(120);
    expect(result.questionCount).toBe(0);
  });

  it("removes repeated questions within one uploaded exam after normalizing whitespace", () => {
    const exam = fullExamImportSchema.parse(createValidExam());
    exam.sections[0].questions[11].prompt = `  ${exam.sections[0].questions[10].prompt.replace(" ", "   ")}  `;

    const result = removeDuplicateImportedQuestions(exam, []);
    expect(result.duplicateCount).toBe(1);
    expect(result.questionCount).toBe(119);
    expect(result.exam.sections[0].questions).toHaveLength(49);
  });
});
