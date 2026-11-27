import { randomUUID } from "node:crypto";
import type { ListeningScriptCreateManyInput } from "@/generated/prisma/models/ListeningScript";
import type { QuestionCreateManyInput } from "@/generated/prisma/models/Question";
import type { QuestionOptionCreateManyInput } from "@/generated/prisma/models/QuestionOption";
import type { ReadingPassageCreateManyInput } from "@/generated/prisma/models/ReadingPassage";
import type { FullExamImport } from "@/lib/validation/full-exam-import";

function getMappedId(map: Map<string, string>, ref: string, label: string) {
  const id = map.get(ref);
  if (!id) throw new Error(`Missing ${label} reference: ${ref}`);
  return id;
}

export function buildFullExamPracticeCopies(
  exam: FullExamImport,
  createId: () => string = randomUUID,
) {
  const passageRefs = new Set(exam.sections.flatMap((section) =>
    section.questions.flatMap((question) => question.readingPassageRef ? [question.readingPassageRef] : []),
  ));
  const scriptRefs = new Set(exam.sections.flatMap((section) =>
    section.questions.flatMap((question) => question.listeningScriptRef ? [question.listeningScriptRef] : []),
  ));
  const sourcePassages = exam.readingPassages.filter((passage) => passageRefs.has(passage.ref));
  const sourceScripts = exam.listeningScripts.filter((script) => scriptRefs.has(script.ref));
  const passageIds = new Map(sourcePassages.map((passage) => [passage.ref, createId()]));
  const scriptIds = new Map(sourceScripts.map((script) => [script.ref, createId()]));
  const passages: ReadingPassageCreateManyInput[] = sourcePassages.map((passage) => ({
    id: getMappedId(passageIds, passage.ref, "practice reading passage"),
    title: passage.title,
    content: passage.content,
    wordCount: passage.content.split(/\s+/).length,
    source: "Copied from a full exam for skill practice",
  }));
  const scripts: ListeningScriptCreateManyInput[] = sourceScripts.map((script) => ({
    id: getMappedId(scriptIds, script.ref, "practice listening script"),
    title: script.title,
    transcript: script.transcript,
    durationSec: script.durationSec,
  }));

  const questions: QuestionCreateManyInput[] = [];
  const options: QuestionOptionCreateManyInput[] = [];
  for (const section of exam.sections) {
    for (const item of section.questions) {
      const questionId = createId();
      let correctAnswerId: string | null = null;
      (item.options ?? []).forEach((option, index) => {
        const optionId = createId();
        options.push({ id: optionId, questionId, text: option.text, position: index + 1 });
        if (item.correctOptionPosition === index + 1) correctAnswerId = optionId;
      });

      questions.push({
        id: questionId,
        prompt: item.prompt,
        instructions: item.instructions ?? null,
        skill: section.skill,
        questionType: item.questionType,
        scope: "PRACTICE_ONLY",
        difficulty: item.difficulty,
        explanation: item.explanation ?? null,
        correctAnswerId,
        metadata: item.metadata,
        readingPassageId: item.readingPassageRef
          ? getMappedId(passageIds, item.readingPassageRef, "practice reading passage")
          : null,
        listeningScriptId: item.listeningScriptRef
          ? getMappedId(scriptIds, item.listeningScriptRef, "practice listening script")
          : null,
      });
    }
  }

  return { passages, scripts, questions, options };
}
