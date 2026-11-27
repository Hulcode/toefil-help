import { describe, expect, it } from "vitest";
import { getPracticeSetKey } from "./practice-set-key";

describe("getPracticeSetKey", () => {
  it("generates the same key regardless of question order", () => {
    expect(getPracticeSetKey(["q2", "q1"])).toBe(getPracticeSetKey(["q1", "q2"]));
  });

  it("rejects empty or incomplete sets", () => {
    expect(() => getPracticeSetKey([])).toThrow("A practice set needs question IDs.");
    expect(() => getPracticeSetKey(["q1", ""])).toThrow("A practice set needs question IDs.");
  });
});
