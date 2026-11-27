import { describe, expect, it } from "vitest";
import {
  getPracticeSelfRatingLabel,
  mergePracticeSelfRating,
  readPracticeAutoMark,
  readPracticeSelfRating,
} from "./practice-self-rating";

describe("practice self-rating", () => {
  it("reads only valid 0–4 integer self-ratings", () => {
    expect(readPracticeSelfRating({ selfRating: 0 })).toBe(0);
    expect(readPracticeSelfRating({ selfRating: 4 })).toBe(4);
    expect(readPracticeSelfRating({ selfRating: 5 })).toBeNull();
    expect(readPracticeSelfRating({ selfRating: 2.5 })).toBeNull();
    expect(readPracticeSelfRating(null)).toBeNull();
  });

  it("preserves existing submission metadata when saving a self-rating", () => {
    expect(mergePracticeSelfRating({ tileIndices: [1, 0] }, 3)).toEqual({
      tileIndices: [1, 0],
      selfRating: 3,
    });
  });

  it("reads a saved automatic mark without confusing it with self-rating", () => {
    expect(readPracticeAutoMark({ autoMark: true })).toBe(true);
    expect(readPracticeAutoMark({ autoMark: false })).toBe(false);
    expect(readPracticeAutoMark({ autoMark: null })).toBeNull();
  });

  it("uses the shared rubric labels", () => {
    expect(getPracticeSelfRatingLabel(3)).toBe("Effective");
    expect(getPracticeSelfRatingLabel(8)).toBeNull();
  });
});
