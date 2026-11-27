import { describe, expect, it } from "vitest";
import {
  getLockedSequenceIds,
  getPassedSequenceIds,
  isPassingScore,
  isPassingSectionResults,
} from "./sequencing";

describe("practice sequence gates", () => {
  it("uses a 50 percent pass threshold and requires a scored attempt", () => {
    expect(isPassingScore(5, 10)).toBe(true);
    expect(isPassingScore(4, 10)).toBe(false);
    expect(isPassingScore(0, 0)).toBe(false);
    expect(isPassingScore(null, 10)).toBe(false);
  });

  it("uses the combined auto-scored marks across exam sections", () => {
    expect(isPassingSectionResults([
      { rawScore: 4, maxScore: 10 },
      { rawScore: 1, maxScore: 0 },
      { rawScore: 1, maxScore: 2 },
    ])).toBe(true);
    expect(isPassingSectionResults([{ rawScore: 0, maxScore: 0 }])).toBe(false);
  });

  it("unlocks the next item only when its immediate predecessor is complete", () => {
    expect([...getLockedSequenceIds(["one", "two", "three"], [])]).toEqual(["two", "three"]);
    expect([...getLockedSequenceIds(["one", "two", "three"], ["one"])])
      .toEqual(["three"]);
  });

  it("keeps a sequence item passed even if a later retake fails", () => {
    const passedIds = getPassedSequenceIds([
      { sequenceId: "one", score: 5, maxScore: 10 },
      { sequenceId: "one", score: 2, maxScore: 10 },
    ]);
    expect([...getLockedSequenceIds(["one", "two"], passedIds)]).toEqual([]);
  });
});
