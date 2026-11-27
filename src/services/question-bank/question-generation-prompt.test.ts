import { describe, expect, it } from "vitest";
import { buildQuestionGenerationPrompt } from "./question-generation-prompt";

describe("buildQuestionGenerationPrompt", () => {
  it("requests import-compatible multiple-choice JSON", () => {
    const prompt = buildQuestionGenerationPrompt({
      skill: "READING",
      questionType: "READ_IN_DAILY_LIFE",
      difficulty: "MEDIUM",
      count: 5,
    });

    expect(prompt).toContain("exactly 5 question objects");
    expect(prompt).toContain('"questionType": "READ_IN_DAILY_LIFE"');
    expect(prompt).toContain('"correctOptionPosition": 1');
    expect(prompt).toContain("exactly four options");
  });

  it("omits answer options for open-response JSON and rejects a mismatched task", () => {
    const prompt = buildQuestionGenerationPrompt({
      skill: "SPEAKING",
      questionType: "TAKE_AN_INTERVIEW",
      difficulty: "HARD",
      count: 2,
    });

    expect(prompt).toContain('Do not include "options" or "correctOptionPosition"');
    expect(() => buildQuestionGenerationPrompt({
      skill: "SPEAKING",
      questionType: "ACADEMIC_TALK",
      difficulty: "HARD",
      count: 2,
    })).toThrow(/does not match/);
  });
});
