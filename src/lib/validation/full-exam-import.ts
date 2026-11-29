import { z } from "zod";
import { TOEFL_PRACTICE_QUESTION_COUNTS, TOEFL_PRACTICE_SECTIONS } from "../../services/exams/toefl-blueprint";

const questionTypesBySkill = {
  READING: ["COMPLETE_THE_WORDS", "READ_IN_DAILY_LIFE", "READ_ACADEMIC_PASSAGE"],
  LISTENING: ["CHOOSE_A_RESPONSE", "CONVERSATION", "ANNOUNCEMENT", "ACADEMIC_TALK"],
  WRITING: ["BUILD_A_SENTENCE", "WRITE_AN_EMAIL", "ACADEMIC_DISCUSSION"],
  SPEAKING: ["LISTEN_AND_REPEAT", "TAKE_AN_INTERVIEW"],
} as const;

const importedQuestionSchema = z.object({
  prompt: z.string().trim().min(3).max(5000),
  questionType: z.enum([
    "COMPLETE_THE_WORDS",
    "READ_IN_DAILY_LIFE",
    "READ_ACADEMIC_PASSAGE",
    "CHOOSE_A_RESPONSE",
    "CONVERSATION",
    "ANNOUNCEMENT",
    "ACADEMIC_TALK",
    "LISTEN_AND_REPEAT",
    "TAKE_AN_INTERVIEW",
    "BUILD_A_SENTENCE",
    "WRITE_AN_EMAIL",
    "ACADEMIC_DISCUSSION",
  ]),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
  instructions: z.string().trim().max(2000).optional(),
  explanation: z.string().trim().max(5000).optional(),
  options: z.array(z.object({ text: z.string().trim().min(1).max(1000) }).strict()).min(2).max(6).optional(),
  correctOptionPosition: z.number().int().min(1).max(6).optional(),
  readingPassageRef: z.string().trim().min(1).max(50).optional(),
  listeningScriptRef: z.string().trim().min(1).max(50).optional(),
  metadata: z.object({
    answerKey: z.string().trim().max(1000).optional(),
    tiles: z.array(z.string().trim().min(1).max(100)).min(2).max(40).optional(),
    sampleResponse: z.string().trim().max(5000).optional(),
    answerGuidance: z.string().trim().max(2000).optional(),
    emailTo: z.string().trim().max(200).optional(),
    emailSubject: z.string().trim().max(200).optional(),
    evaluationCriteria: z.union([
      z.array(z.string().trim().min(1).max(500)).max(10),
      z.string().trim().min(1).max(2000).transform((criteria) => [criteria]),
    ]).optional(),
    responseTimeSec: z.number().int().min(1).max(600).optional(),
  }).strict().default({}),
}).strict();

const examSectionSchema = z.object({
  skill: z.enum(["READING", "LISTENING", "WRITING", "SPEAKING"]),
  questions: z.array(importedQuestionSchema).min(1).max(50),
}).strict();

export const fullExamImportSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional(),
  readingPassages: z.array(z.object({
    ref: z.string().trim().min(1).max(50),
    title: z.string().trim().min(1).max(200),
    content: z.string().trim().min(1).max(20000),
  }).strict()).max(50),
  listeningScripts: z.array(z.object({
    ref: z.string().trim().min(1).max(50),
    title: z.string().trim().min(1).max(200),
    transcript: z.string().trim().min(1).max(20000),
    durationSec: z.number().int().min(1).max(600).default(90),
  }).strict()).max(60),
  sections: z.array(examSectionSchema).length(4),
}).strict().superRefine((exam, context) => {
  const passageRefs = new Set(exam.readingPassages.map(({ ref }) => ref));
  const scriptRefs = new Set(exam.listeningScripts.map(({ ref }) => ref));
  const completeWordBlankRefs = new Set<string>();

  if (passageRefs.size !== exam.readingPassages.length) {
    context.addIssue({ code: "custom", path: ["readingPassages"], message: "Reading passage refs must be unique." });
  }
  if (scriptRefs.size !== exam.listeningScripts.length) {
    context.addIssue({ code: "custom", path: ["listeningScripts"], message: "Listening script refs must be unique." });
  }

  for (const [sectionIndex, expectedSection] of TOEFL_PRACTICE_SECTIONS.entries()) {
    const section = exam.sections[sectionIndex];
    if (!section) continue;

    if (section.skill !== expectedSection.skill) {
      context.addIssue({
        code: "custom",
        path: ["sections", sectionIndex, "skill"],
        message: `Section ${sectionIndex + 1} must be ${expectedSection.skill}.`,
      });
    }

    const expectedCount = TOEFL_PRACTICE_QUESTION_COUNTS[expectedSection.skill];
    if (section.questions.length !== expectedCount) {
      context.addIssue({
        code: "custom",
        path: ["sections", sectionIndex, "questions"],
        message: `${expectedSection.title} must contain exactly ${expectedCount} questions.`,
      });
    }

    for (const requiredType of expectedSection.taskTypes) {
      if (!section.questions.some((question) => question.questionType === requiredType)) {
        context.addIssue({
          code: "custom",
          path: ["sections", sectionIndex, "questions"],
          message: `${expectedSection.title} must include at least one ${requiredType} question.`,
        });
      }
    }

    section.questions.forEach((question, questionIndex) => {
      const path = ["sections", sectionIndex, "questions", questionIndex];
      if (!(questionTypesBySkill[expectedSection.skill] as readonly string[]).includes(question.questionType)) {
        context.addIssue({ code: "custom", path: [...path, "questionType"], message: "Task type does not match its section." });
      }

      const objective = expectedSection.skill === "READING" || expectedSection.skill === "LISTENING";
      if (question.questionType === "COMPLETE_THE_WORDS") {
        if (question.options?.length || question.correctOptionPosition !== undefined) {
          context.addIssue({
            code: "custom",
            path,
            message: "Complete-the-Words questions use inline text input and must not include options or correctOptionPosition.",
          });
        }

        const answerKey = question.metadata.answerKey;
        if (!answerKey || !/^[A-Za-z]+$/.test(answerKey)) {
          context.addIssue({
            code: "custom",
            path: [...path, "metadata", "answerKey"],
            message: "Complete-the-Words questions require an alphabetic metadata.answerKey.",
          });
        }

        const blankNumberMatch = question.prompt.match(/\bblank\s+(\d+)\b/i);
        if (!blankNumberMatch) {
          context.addIssue({
            code: "custom",
            path: [...path, "prompt"],
            message: "Complete-the-Words prompts must identify their numbered passage blank.",
          });
        }

        const passage = question.readingPassageRef
          ? exam.readingPassages.find(({ ref }) => ref === question.readingPassageRef)
          : undefined;
        if (passage && blankNumberMatch) {
          const blankNumber = Number(blankNumberMatch[1]);
          const markerPattern = new RegExp(`\\[${blankNumber}\\]\\s*([A-Za-z]+)(_{2,})`, "g");
          const markers: RegExpExecArray[] = [];
          let marker = markerPattern.exec(passage.content);
          while (marker) {
            markers.push(marker);
            marker = markerPattern.exec(passage.content);
          }

          if (markers.length !== 1) {
            context.addIssue({
              code: "custom",
              path: [...path, "readingPassageRef"],
              message: `Blank ${blankNumber} must appear exactly once as a numbered inline blank in its referenced passage.`,
            });
          } else {
            const blankRef = `${passage.ref}:${blankNumber}`;
            if (completeWordBlankRefs.has(blankRef)) {
              context.addIssue({
                code: "custom",
                path: [...path, "prompt"],
                message: `Blank ${blankNumber} must have exactly one matching question.`,
              });
            }
            completeWordBlankRefs.add(blankRef);

            const prefix = markers[0][1];
            const missingLetterCount = answerKey ? answerKey.length - prefix.length : 0;
            if (
              !answerKey ||
              !answerKey.toLowerCase().startsWith(prefix.toLowerCase()) ||
              missingLetterCount < 2 ||
              markers[0][2].length !== missingLetterCount
            ) {
              context.addIssue({
                code: "custom",
                path: [...path, "metadata", "answerKey"],
                message: "The answer key must start with the passage prefix, and the underscores must match its missing-letter count.",
              });
            }
          }
        }
      } else if (objective && (!question.options || question.options.length < 2 ||
        !question.correctOptionPosition || question.correctOptionPosition > question.options.length)) {
        context.addIssue({
          code: "custom",
          path,
          message: "Reading and Listening questions require answer options and a valid correctOptionPosition.",
        });
      }
      if (!objective && (question.options?.length || question.correctOptionPosition)) {
        context.addIssue({ code: "custom", path, message: "Speaking and Writing questions must not include multiple-choice options." });
      }

      if (expectedSection.skill === "READING") {
        if (!question.readingPassageRef || !passageRefs.has(question.readingPassageRef)) {
          context.addIssue({ code: "custom", path: [...path, "readingPassageRef"], message: "Every Reading question must reference a passage in readingPassages." });
        }
      } else if (question.readingPassageRef) {
        context.addIssue({ code: "custom", path: [...path, "readingPassageRef"], message: "Only Reading questions can reference a reading passage." });
      }

      const needsSpeechScript = expectedSection.skill === "LISTENING" ||
        (expectedSection.skill === "SPEAKING" && question.questionType === "LISTEN_AND_REPEAT");
      if (needsSpeechScript && (!question.listeningScriptRef || !scriptRefs.has(question.listeningScriptRef))) {
        context.addIssue({ code: "custom", path: [...path, "listeningScriptRef"], message: "This question must reference a transcript in listeningScripts; browser speech synthesis will voice it." });
      }
      if (!needsSpeechScript && question.listeningScriptRef) {
        context.addIssue({ code: "custom", path: [...path, "listeningScriptRef"], message: "This question type does not use a listening script." });
      }

      if (question.questionType === "BUILD_A_SENTENCE" &&
        (!question.metadata.answerKey || !question.metadata.tiles || question.metadata.tiles.length < 2)) {
        context.addIssue({ code: "custom", path: [...path, "metadata"], message: "Build a Sentence questions require metadata.answerKey and metadata.tiles." });
      }
      if ((expectedSection.skill === "SPEAKING" ||
        (expectedSection.skill === "WRITING" && question.questionType !== "BUILD_A_SENTENCE")) &&
        !question.metadata.sampleResponse) {
        context.addIssue({ code: "custom", path: [...path, "metadata", "sampleResponse"], message: "Speaking and open-response Writing questions require a model sampleResponse." });
      }
    });
  }

  for (const passage of exam.readingPassages) {
    const markerPattern = /\[(\d+)\]\s*[A-Za-z]+_{2,}/g;
    let marker = markerPattern.exec(passage.content);
    while (marker) {
      if (!completeWordBlankRefs.has(`${passage.ref}:${Number(marker[1])}`)) {
        context.addIssue({
          code: "custom",
          path: ["readingPassages", "content"],
          message: `Inline blank ${marker[1]} in passage ${passage.ref} has no matching COMPLETE_THE_WORDS question.`,
        });
      }
      marker = markerPattern.exec(passage.content);
    }
  }
});

export type FullExamImport = z.infer<typeof fullExamImportSchema>;
