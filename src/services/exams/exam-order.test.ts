import { describe, expect, it } from "vitest";
import { moveExamToPosition, type OrderedExam } from "./exam-order";

const exams: OrderedExam[] = [
  { id: "exam-1", sequence: 1 },
  { id: "exam-2", sequence: 2 },
  { id: "exam-3", sequence: 3 },
  { id: "exam-4", sequence: 4 },
];

describe("moveExamToPosition", () => {
  it("moves an exam to an earlier position and renumbers the order", () => {
    expect(moveExamToPosition(exams, "exam-3", 2)).toEqual([
      { id: "exam-1", sequence: 1 },
      { id: "exam-3", sequence: 2 },
      { id: "exam-2", sequence: 3 },
      { id: "exam-4", sequence: 4 },
    ]);
  });

  it("moves an exam after the last exam when requested", () => {
    expect(moveExamToPosition(exams, "exam-3", 4).map(({ id }) => id))
      .toEqual(["exam-1", "exam-2", "exam-4", "exam-3"]);
  });

  it("rejects an invalid position or unknown exam", () => {
    expect(() => moveExamToPosition(exams, "exam-2", 5)).toThrow("Choose an exam position");
    expect(() => moveExamToPosition(exams, "missing", 1)).toThrow("Exam not found");
  });
});
