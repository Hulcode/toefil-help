import { describe, expect, it } from "vitest";
import {
  buildFullExamGenerationPrompt,
  DEFAULT_CEFR_TARGET,
} from "./full-exam-generation-prompt";

describe("buildFullExamGenerationPrompt", () => {
  it("requests one complete 120-question exam with linked assets and model responses", () => {
    const prompt = buildFullExamGenerationPrompt("TOEFL Mock Exam 2");

    expect(prompt).toContain("exactly 50 questions");
    expect(prompt).toContain("exactly 47 questions");
    expect(prompt).toContain("exactly 12 questions");
    expect(prompt).toContain("exactly 11 questions");
    expect(prompt).toContain("listeningScriptRef");
    expect(prompt).toContain("metadata.sampleResponse");
    expect(prompt).toContain("Browser speech synthesis");
    expect(prompt).toContain(`Target CEFR range: ${DEFAULT_CEFR_TARGET}`);
  });

  it("sets exact type quotas and prevents mismatched material references", () => {
    const prompt = buildFullExamGenerationPrompt("TOEFL Mock Exam 2");

    expect(prompt).toContain("10 COMPLETE_THE_WORDS, 10 READ_IN_DAILY_LIFE, and 30 READ_ACADEMIC_PASSAGE");
    expect(prompt).toContain("10 CHOOSE_A_RESPONSE, 15 CONVERSATION, 7 ANNOUNCEMENT, and 15 ACADEMIC_TALK");
    expect(prompt).toContain("4 BUILD_A_SENTENCE, 4 WRITE_AN_EMAIL, and 4 ACADEMIC_DISCUSSION");
    expect(prompt).toContain("6 LISTEN_AND_REPEAT and 5 TAKE_AN_INTERVIEW");
    expect(prompt).toContain("Give every item its own script ref; never attach these items to a conversation");
    expect(prompt).toContain("The full answer must start with the visible prefix");
    expect(prompt).toContain("[1]restor_____");
    expect(prompt).toContain('"restor_____ [1]ation" is invalid');
    expect(prompt).toContain("Its referenced script transcript must be exactly one clear, natural sentence of 8–14 words");
    expect(prompt).toContain("Never share a ref across different Listening types or between Listening and Speaking");
  });

  it("adds source-dependent answer and parallel-distractor guidance", () => {
    const prompt = buildFullExamGenerationPrompt("TOEFL Mock Exam 2");

    expect(prompt).toContain("Every answer must depend on its referenced passage, notice, or recording.");
    expect(prompt).toContain("If removing the source would still leave the answer obvious, rewrite the item.");
    expect(prompt).toContain("Do not make the correct option consistently longer");
    expect(prompt).toContain("Distractors should be plausible to a student who missed, confused, or overgeneralized a detail");
  });

  it("uses the selected CEFR band to tailor language guidance", () => {
    const prompt = buildFullExamGenerationPrompt("TOEFL Mock Exam 2", "A1-A2");

    expect(prompt).toContain("Target CEFR range: A1-A2");
    expect(prompt).toContain("Use high-frequency everyday vocabulary, short direct sentences");
  });

  it("requires a usable exam title", () => {
    expect(() => buildFullExamGenerationPrompt(" ")).toThrow(/exam title/);
  });
});
