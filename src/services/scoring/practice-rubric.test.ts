import { describe, expect, it } from "vitest";
import {
  getOverallPracticeScore,
  parseCriterionScores,
  readCriterionScores,
} from "./practice-rubric";

describe("practice scoring rubric", () => {
  it("calculates the overall score as the rounded mean of all criteria", () => {
    expect(getOverallPracticeScore({
      task_fulfillment: 4,
      organization: 2,
      language_use: 3,
    }, "writing")).toBe(3);
  });

  it("requires a valid score for every criterion", () => {
    const formData = new FormData();
    formData.set("criterion_task_response", "4");
    formData.set("criterion_delivery", "3");

    expect(() => parseCriterionScores(formData, "speaking"))
      .toThrow("Choose a 0–4 score for Language control.");
  });

  it("reads a complete stored rubric and ignores legacy empty values", () => {
    expect(readCriterionScores({
      task_response: 2,
      delivery: 3,
      language_control: 4,
    }, "speaking")).toEqual({
      task_response: 2,
      delivery: 3,
      language_control: 4,
    });
    expect(readCriterionScores({}, "speaking")).toBeNull();
  });
});
