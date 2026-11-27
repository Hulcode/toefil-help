import { describe, expect, it } from "vitest";
import { getAssessmentPercentage } from "./assessment-mark";

describe("getAssessmentPercentage", () => {
  it("calculates a rounded percentage mark", () => {
    expect(getAssessmentPercentage(1, 12)).toBe(8);
    expect(getAssessmentPercentage(5, 12)).toBe(42);
  });

  it("handles perfect scores and rejects invalid score ranges", () => {
    expect(getAssessmentPercentage(12, 12)).toBe(100);
    expect(getAssessmentPercentage(0, 0)).toBeNull();
    expect(getAssessmentPercentage(13, 12)).toBeNull();
  });
});
