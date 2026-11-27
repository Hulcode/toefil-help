import { describe, expect, it } from "vitest";
import { PRACTICE_QUESTIONS_PER_SET, splitPracticeQuestions } from "./practice-sets";

describe("splitPracticeQuestions", () => {
  it("chunks a 50-question input into two 25-question sets", () => {
    const sets = splitPracticeQuestions(Array.from({ length: 50 }, (_, index) => index));

    expect(sets).toHaveLength(2);
    expect(sets.map((set) => set.length)).toEqual([25, 25]);
    expect(sets.flat()).toEqual(Array.from({ length: 50 }, (_, index) => index));
  });

  it("keeps a smaller final set when the question count is not divisible by 25", () => {
    expect(splitPracticeQuestions(Array.from({ length: 47 }, (_, index) => index)).map((set) => set.length))
      .toEqual([25, 22]);
    expect(PRACTICE_QUESTIONS_PER_SET).toBe(25);
  });

  it("uses the same 25-question set size for large and smaller skill pools", () => {
    expect(splitPracticeQuestions(Array.from({ length: 60 }, (_, index) => index)).map((set) => set.length))
      .toEqual([25, 25, 10]);
    expect(splitPracticeQuestions(Array.from({ length: 11 }, (_, index) => index)).map((set) => set.length))
      .toEqual([11]);
  });
});
