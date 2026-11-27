import { describe, expect, it } from "vitest";
import { getPracticeLevel } from "./practice-level";

describe("getPracticeLevel", () => {
  it("uses the saved difficulty when it is explicitly easy or hard", () => {
    expect(getPracticeLevel("READING", "READ_ACADEMIC_PASSAGE", "Infer the reason", "EASY")).toBe("EASY");
    expect(getPracticeLevel("LISTENING", "CONVERSATION", "What happened?", "HARD")).toBe("HARD");
  });

  it("places existing seeded question types into usable practice levels", () => {
    expect(getPracticeLevel("READING", "COMPLETE_THE_WORDS", "Complete the word", "MEDIUM")).toBe("EASY");
    expect(getPracticeLevel("READING", "READ_ACADEMIC_PASSAGE", "What can be inferred?", "MEDIUM")).toBe("HARD");
    expect(getPracticeLevel("LISTENING", "ACADEMIC_TALK", "What is the main idea?", "MEDIUM")).toBe("HARD");
    expect(getPracticeLevel("LISTENING", "CONVERSATION", "Where will they meet?", "MEDIUM")).toBe("MEDIUM");
  });
});
