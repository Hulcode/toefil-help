import { describe, expect, it } from "vitest";
import { getStudentQuestionMetadata } from "./student-question-metadata";

describe("getStudentQuestionMetadata", () => {
  it("preserves email response details for student-facing question views", () => {
    expect(getStudentQuestionMetadata({
      questionType: "WRITE_AN_EMAIL",
      prompt: "Write an email.",
      metadata: { emailTo: "editor@example.com", emailSubject: "Submission form issue" },
      passageContent: null,
    })).toEqual({
      emailTo: "editor@example.com",
      emailSubject: "Submission form issue",
    });
  });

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
