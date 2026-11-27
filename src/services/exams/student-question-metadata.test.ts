import { describe, expect, it } from "vitest";
import { getStudentQuestionMetadata } from "./student-question-metadata";

describe("getStudentQuestionMetadata", () => {
  it("derives only the missing-letter count for an inline passage blank", () => {
    const metadata = getStudentQuestionMetadata({
      questionType: "COMPLETE_THE_WORDS",
      prompt: "Type the complete word for blank 6.",
      metadata: { answerKey: "humidity" },
      passageContent: "The room has carefully controlled [6] humid_____.",
    });

    expect(metadata).toEqual({
      blankNumber: 6,
      answerPrefix: "humid",
      answerLength: 3,
    });
    expect(metadata).not.toHaveProperty("answerKey");
  });

  it("leaves non-word questions without blank metadata", () => {
    expect(getStudentQuestionMetadata({
      questionType: "READ_ACADEMIC_PASSAGE",
      prompt: "What is the main idea?",
      metadata: { answerKey: "hidden" },
      passageContent: "A passage.",
    })).toEqual({});
  });
});
