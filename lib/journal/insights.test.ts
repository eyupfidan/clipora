import { describe, expect, it } from "vitest";
import { addDays, computeStreaks, getOnThisDayDates } from "@/lib/journal/insights";
import { getMoodEmoji, normalizeMood } from "@/lib/journal/mood";

describe("computeStreaks", () => {
  it("counts the current streak ending today", () => {
    expect(computeStreaks(["2026-12-01", "2026-12-02", "2026-12-03"], "2026-12-03")).toEqual({ current: 3, longest: 3 });
  });

  it("keeps the current streak alive when today has no entry yet", () => {
    expect(computeStreaks(["2026-12-01", "2026-12-02"], "2026-12-03")).toEqual({ current: 2, longest: 2 });
  });

  it("resets the current streak after a missed day", () => {
    expect(computeStreaks(["2026-11-20", "2026-11-21", "2026-11-22", "2026-12-01"], "2026-12-03")).toEqual({ current: 0, longest: 3 });
  });

  it("handles month and year boundaries and duplicates", () => {
    expect(computeStreaks(["2025-12-31", "2026-01-01", "2026-01-01", "2026-01-02"], "2026-01-02")).toEqual({ current: 3, longest: 3 });
  });

  it("returns zeros without entries", () => {
    expect(computeStreaks([], "2026-12-03")).toEqual({ current: 0, longest: 0 });
  });
});

describe("getOnThisDayDates", () => {
  it("returns earlier years on the same month and day, newest first", () => {
    expect(getOnThisDayDates("2026-12-03", ["2024-12-03", "2025-12-03", "2026-12-03", "2025-12-04"])).toEqual(["2025-12-03", "2024-12-03"]);
  });
});

describe("addDays", () => {
  it("crosses month boundaries", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("mood helpers", () => {
  it("accepts only integers from 1 to 5", () => {
    expect(normalizeMood(3)).toBe(3);
    expect(normalizeMood(0)).toBeNull();
    expect(normalizeMood(6)).toBeNull();
    expect(normalizeMood(2.5)).toBeNull();
    expect(normalizeMood("4")).toBeNull();
  });

  it("maps moods to emoji", () => {
    expect(getMoodEmoji(5)).toBe("😄");
    expect(getMoodEmoji(null)).toBeNull();
  });
});
