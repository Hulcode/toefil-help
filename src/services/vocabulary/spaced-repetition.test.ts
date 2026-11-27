import { describe, expect, it } from "vitest";
import { scheduleReview } from "./spaced-repetition";

describe("scheduleReview", () => {
  it("schedules a first successful review for one day", () => {
    expect(scheduleReview(0, 2.5, 0, 5).intervalDays).toBe(1);
  });

  it("schedules a second successful review for six days", () => {
    expect(scheduleReview(1, 2.5, 1, 5).intervalDays).toBe(6);
  });

  it("resets failed reviews to one day", () => {
    expect(scheduleReview(4, 2.5, 30, 2)).toMatchObject({
      repetitions: 0,
      intervalDays: 1,
    });
  });
});
