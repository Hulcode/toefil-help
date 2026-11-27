import { describe, expect, it } from "vitest";
import {
  audioItems,
  practiceQuestions,
  readingPassages,
} from "../exams/toefl-practice-content";
import {
  practicePoolPassages,
  practicePoolQuestions,
  practicePoolScripts,
} from "./practice-pool-content";

describe("separate skill-practice content", () => {
  it("seeds independent practice questions for every skill without reusing exam question IDs", () => {
    const examIds = new Set(practiceQuestions.map((question) => question.id));
    const practiceIds = practicePoolQuestions.map((question) => question.id);
    const counts = practicePoolQuestions.reduce<Record<string, number>>((result, question) => {
      result[question.skill] = (result[question.skill] ?? 0) + 1;
      return result;
    }, {});

    expect(new Set(practiceIds).size).toBe(practiceIds.length);
    expect(practiceIds.some((id) => examIds.has(id))).toBe(false);
    expect(counts.READING).toBe(12);
    expect(counts.LISTENING).toBe(12);
    expect(counts.WRITING).toBe(12);
    expect(counts.SPEAKING).toBe(25);
  });

  it("references practice-only passages and recordings", () => {
    const passageIds = new Set<string>(practicePoolPassages.map((passage) => passage.id));
    const scriptIds = new Set<string>(practicePoolScripts.map((script) => script.id));
    const examPassageIds = new Set(readingPassages.map((passage) => passage.id));
    const examScriptIds = new Set(audioItems.map((script) => script.id));
    const passagesById = new Map<string, (typeof practicePoolPassages)[number]>(
      practicePoolPassages.map((passage) => [passage.id, passage]),
    );

    expect(practicePoolPassages.some((passage) => examPassageIds.has(passage.id))).toBe(false);
    expect(practicePoolScripts.some((script) => examScriptIds.has(script.id))).toBe(false);

    for (const question of practicePoolQuestions) {
      if (question.skill === "READING") expect(passageIds.has(question.readingPassageId ?? "")).toBe(true);
      if (question.questionType === "LISTEN_AND_REPEAT" || question.skill === "LISTENING") {
        expect(scriptIds.has(question.listeningScriptId ?? "")).toBe(true);
      }
      if (question.questionType === "COMPLETE_THE_WORDS") {
        const blankNumber = question.prompt.match(/\bblank\s+(\d+)\b/i)?.[1];
        const answerKey = question.metadata?.answerKey;
        const passage = passagesById.get(question.readingPassageId ?? "");
        const marker = blankNumber && passage
          ? passage.content.match(new RegExp(`\\[${blankNumber}\\]\\s*([A-Za-z]+)(_{2,})`))
          : null;

        expect(typeof answerKey).toBe("string");
        expect(marker).not.toBeNull();
        if (typeof answerKey === "string" && marker) {
          expect(answerKey.toLowerCase().startsWith(marker[1].toLowerCase())).toBe(true);
          expect(marker[2].length).toBe(answerKey.length - marker[1].length);
        }
      }
    }
  });
});
