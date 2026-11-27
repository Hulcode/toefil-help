import { describe, expect, it } from "vitest";
import { calculateStreak, getCurrentStreakCount, getUtcDateKey } from "./record-learning-activity";

describe("calculateStreak", () => {
  it("starts a streak and increments only on the next UTC day", () => {
    expect(calculateStreak(null, "2026-03-10")).toEqual({
      dateKey: "2026-03-10",
      count: 1,
    });
    expect(calculateStreak({ dateKey: "2026-03-09", count: 4 }, "2026-03-10")).toEqual({
      dateKey: "2026-03-10",
      count: 5,
    });
  });

  it("does not increment twice in one day and resets after a missed day", () => {
    expect(calculateStreak({ dateKey: "2026-03-10", count: 4 }, "2026-03-10")).toEqual({
      dateKey: "2026-03-10",
      count: 4,
    });
    expect(calculateStreak({ dateKey: "2026-03-08", count: 4 }, "2026-03-10")).toEqual({
      dateKey: "2026-03-10",
      count: 1,
    });
  });

  it("uses UTC for activity dates", () => {
    expect(getUtcDateKey(new Date("2026-03-10T00:30:00+02:00"))).toBe("2026-03-09");
  });

  it("expires a displayed streak after a full missed UTC day", () => {
    expect(getCurrentStreakCount({ dateKey: "2026-03-09", count: 4 }, "2026-03-10")).toBe(4);
    expect(getCurrentStreakCount({ dateKey: "2026-03-08", count: 4 }, "2026-03-10")).toBe(0);
  });
});
