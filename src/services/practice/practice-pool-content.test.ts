import { describe, expect, it } from "vitest";
import {
  getPracticeContentValidationErrors,
  practiceQuestions,
} from "../exams/toefl-practice-content";
import { practicePoolQuestions } from "./practice-pool-content";

const expectedPracticePoolCounts = {
  READING: 12,
  LISTENING: 12,
  WRITING: 12,
  SPEAKING: 25,
} as const;

const expectedTaskTypes = {
  READING: ["COMPLETE_THE_WORDS", "READ_IN_DAILY_LIFE", "READ_ACADEMIC_PASSAGE"],
  LISTENING: ["CHOOSE_A_RESPONSE", "CONVERSATION", "ANNOUNCEMENT", "ACADEMIC_TALK"],
  WRITING: ["BUILD_A_SENTENCE", "WRITE_AN_EMAIL", "ACADEMIC_DISCUSSION"],
  SPEAKING: ["LISTEN_AND_REPEAT", "TAKE_AN_INTERVIEW"],
} as const;

describe("seeded question coverage", () => {
  it("keeps the complete exam content valid", () => {
    expect(getPracticeContentValidationErrors()).toEqual([]);
    expect(practiceQuestions).toHaveLength(120);
  });

  it("seeds the independent practice pool across all skills and task types", () => {
    expect(practicePoolQuestions).toHaveLength(61);
    for (const [skill, expectedCount] of Object.entries(expectedPracticePoolCounts)) {
      const questions = practicePoolQuestions.filter((question) => question.skill === skill);
      expect(questions).toHaveLength(expectedCount);

      for (const questionType of expectedTaskTypes[skill as keyof typeof expectedTaskTypes]) {
        expect(questions.some((question) => question.questionType === questionType)).toBe(true);
      }
    }

    const examIds = new Set(practiceQuestions.map((question) => question.id));
    expect(practicePoolQuestions.some((question) => examIds.has(question.id))).toBe(false);
    expect(new Set(practicePoolQuestions.map((question) => question.id)).size).toBe(practicePoolQuestions.length);
  });
});
