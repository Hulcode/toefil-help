import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  audioItems,
  expectedQuestionCounts,
  getPracticeContentValidationErrors,
  practiceQuestions,
} from "./toefl-practice-content";
import {
  getPracticeExamValidationErrors,
  TOEFL_PRACTICE_SECTIONS,
} from "./toefl-blueprint";

describe("original TOEFL-format practice exam", () => {
  it("contains the requested question counts in all four sections", () => {
    const counts = practiceQuestions.reduce(
      (result, question) => ({ ...result, [question.skill]: result[question.skill] + 1 }),
      { READING: 0, LISTENING: 0, WRITING: 0, SPEAKING: 0 },
    );

    expect(counts).toEqual(expectedQuestionCounts);
  });

  it("has unique questions, valid keys, and all referenced original audio", () => {
    expect(getPracticeContentValidationErrors()).toEqual([]);
    expect(new Set(audioItems.map((item) => item.id)).size).toBe(audioItems.length);
    expect(audioItems.every((item) => item.segments.length > 0)).toBe(true);
    for (const item of audioItems) {
      const file = resolve(process.cwd(), "public", "audio", "toefl-practice", `${item.id}.wav`);
      const header = readFileSync(file).subarray(0, 12);
      expect(statSync(file).size).toBeGreaterThan(44);
      expect(header.toString("ascii", 0, 4)).toBe("RIFF");
      expect(header.toString("ascii", 8, 12)).toBe("WAVE");
    }
  });

  it("keeps all constructed-response items instructor evaluated", () => {
    const manualQuestions = practiceQuestions.filter((question) =>
      ["WRITE_AN_EMAIL", "ACADEMIC_DISCUSSION", "LISTEN_AND_REPEAT", "TAKE_AN_INTERVIEW"].includes(question.questionType),
    );

    expect(manualQuestions.length).toBe(13);
    expect(manualQuestions.every((question) =>
      typeof question.metadata.answerGuidance === "string" ||
      typeof question.metadata.sampleResponse === "string",
    )).toBe(true);
  });

  it("provides recipient and subject details for email writing tasks", () => {
    const emailQuestions = practiceQuestions.filter((question) => question.questionType === "WRITE_AN_EMAIL");
    expect(emailQuestions.length).toBeGreaterThan(0);
    expect(emailQuestions.every((question) =>
      typeof question.metadata.emailTo === "string" &&
      typeof question.metadata.emailSubject === "string",
    )).toBe(true);
  });

  it("includes each task type defined for the four sections", () => {
    const requiredTypes = {
      READING: ["COMPLETE_THE_WORDS", "READ_IN_DAILY_LIFE", "READ_ACADEMIC_PASSAGE"],
      LISTENING: ["CHOOSE_A_RESPONSE", "CONVERSATION", "ANNOUNCEMENT", "ACADEMIC_TALK"],
      WRITING: ["BUILD_A_SENTENCE", "WRITE_AN_EMAIL", "ACADEMIC_DISCUSSION"],
      SPEAKING: ["LISTEN_AND_REPEAT", "TAKE_AN_INTERVIEW"],
    } as const;

    for (const [skill, types] of Object.entries(requiredTypes)) {
      const present = new Set(practiceQuestions.filter((question) => question.skill === skill).map((question) => question.questionType));
      for (const type of types) expect(present.has(type)).toBe(true);
    }
  });

  it("rejects exams with incomplete sections or an incorrect order or timer", () => {
    const completeSections = TOEFL_PRACTICE_SECTIONS.map((section, index) => ({
      skill: section.skill,
      durationSec: section.durationSec,
      position: index + 1,
      questionTypes: practiceQuestions.filter((question) => question.skill === section.skill).map((question) => question.questionType),
      questionSkills: practiceQuestions.filter((question) => question.skill === section.skill).map((question) => question.skill),
    }));
    expect(getPracticeExamValidationErrors(completeSections)).toEqual([]);
    expect(getPracticeExamValidationErrors([
      { ...completeSections[0], durationSec: completeSections[0].durationSec - 60 },
      ...completeSections.slice(1),
    ])).not.toEqual([]);
    expect(getPracticeExamValidationErrors(completeSections.slice(1))).not.toEqual([]);

    const missingTaskSections = [...completeSections];
    missingTaskSections[0] = {
      ...completeSections[0],
      questionTypes: completeSections[0].questionTypes.filter((type) => type !== "COMPLETE_THE_WORDS"),
    };
    expect(getPracticeExamValidationErrors(missingTaskSections)).toContain("Reading is missing the COMPLETE_THE_WORDS task type.");

    const wrongSkillSections = [...completeSections];
    wrongSkillSections[0] = {
      ...completeSections[0],
      questionSkills: ["LISTENING", ...completeSections[0].questionSkills!.slice(1)],
    };
    expect(getPracticeExamValidationErrors(wrongSkillSections)).toContain("Reading contains a question assigned to the wrong section.");
  });
});
