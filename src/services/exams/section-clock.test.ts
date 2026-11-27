import { describe, expect, it } from "vitest";
import { getSectionStartedAtForResume } from "./section-clock";

describe("section timer pause and resume", () => {
  it("preserves the remaining time regardless of how long the exam stays paused", () => {
    const now = Date.parse("2026-11-25T14:00:00.000Z");
    const startedAt = getSectionStartedAtForResume(1_800, 517_250, now);
    const resumedDeadline = Date.parse(startedAt) + 1_800_000;

    expect(resumedDeadline).toBe(now + 517_250);
  });

  it("accepts a section paused exactly at the deadline", () => {
    const now = Date.parse("2026-11-25T14:00:00.000Z");
    const startedAt = getSectionStartedAtForResume(1_800, 0, now);

    expect(Date.parse(startedAt) + 1_800_000).toBe(now);
  });

  it("rejects remaining time outside the section duration", () => {
    expect(() => getSectionStartedAtForResume(60, 60_001, 0)).toThrow(RangeError);
  });
});
