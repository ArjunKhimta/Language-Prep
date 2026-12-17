import { describe, expect, it } from "vitest";
import { afterLessonCompleted, displayedStreak, type StreakState } from "@/lib/game/streak";
import { localDate } from "@/lib/game/time";

const fresh: StreakState = { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
const state = (currentStreak: number, lastActiveDate: string | null, longestStreak = currentStreak): StreakState => ({
  currentStreak,
  longestStreak,
  lastActiveDate,
});

describe("completing a lesson", () => {
  it("starts a streak of 1 on the first lesson ever", () => {
    expect(afterLessonCompleted(fresh, "2026-12-18")).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastActiveDate: "2026-12-18",
      extendedToday: true,
    });
  });

  it("changes nothing for a second lesson on the same day", () => {
    expect(afterLessonCompleted(state(3, "2026-12-18"), "2026-12-18")).toEqual({
      ...state(3, "2026-12-18"),
      extendedToday: false,
    });
  });

  it("adds 1 when the last lesson was yesterday", () => {
    expect(afterLessonCompleted(state(3, "2026-12-17"), "2026-12-18")).toMatchObject({
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDate: "2026-12-18",
      extendedToday: true,
    });
  });

  it("adds 1 across a month and year end", () => {
    expect(afterLessonCompleted(state(9, "2026-12-31"), "2027-01-01").currentStreak).toBe(10);
  });

  it("resets to 1 after a missed day, keeping the longest streak", () => {
    expect(afterLessonCompleted(state(5, "2026-12-16", 8), "2026-12-18")).toMatchObject({
      currentStreak: 1,
      longestStreak: 8,
      extendedToday: true,
    });
  });

  it("doesn't break the streak if the last active date is somehow in the future", () => {
    expect(afterLessonCompleted(state(4, "2026-12-19"), "2026-12-18")).toMatchObject({
      currentStreak: 4,
      extendedToday: false,
    });
  });
});

describe("the streak shown", () => {
  it("is 0 for someone who has never finished a lesson", () => {
    expect(displayedStreak(fresh, "2026-12-18")).toEqual({ current: 0, activeToday: false });
  });

  it("is the streak, marked done, after a lesson today", () => {
    expect(displayedStreak(state(3, "2026-12-18"), "2026-12-18")).toEqual({ current: 3, activeToday: true });
  });

  it("is still the streak, not yet done today, when the last lesson was yesterday", () => {
    expect(displayedStreak(state(3, "2026-12-17"), "2026-12-18")).toEqual({ current: 3, activeToday: false });
  });

  it("is 0 once a full day has been missed", () => {
    expect(displayedStreak(state(3, "2026-12-16"), "2026-12-18")).toEqual({ current: 0, activeToday: false });
  });
});

describe("midnight and time zones", () => {
  it("counts 23:50 and 00:10 local time as two days", () => {
    const zone = "Europe/Berlin";
    const before = localDate(new Date("2026-01-14T22:50:00Z"), zone); // 23:50 on the 14th
    const after = localDate(new Date("2026-01-14T23:10:00Z"), zone); // 00:10 on the 15th
    const first = afterLessonCompleted(fresh, before);
    const second = afterLessonCompleted(first, after);
    expect(second.currentStreak).toBe(2);
  });

  it("uses each user's own time zone for the same two moments", () => {
    // 20:00 UTC on 1 March, then 13:00 UTC on 2 March.
    const first = new Date("2026-03-01T20:00:00Z");
    const second = new Date("2026-03-02T13:00:00Z");

    // Auckland (UTC+13): 09:00 on 2 March, then 02:00 on 3 March: two different days.
    const auckland = afterLessonCompleted(afterLessonCompleted(fresh, localDate(first, "Pacific/Auckland")), localDate(second, "Pacific/Auckland"));
    expect(auckland.currentStreak).toBe(2);

    // Los Angeles (UTC−8): 12:00 on 1 March, then 05:00 on 2 March: also two days.
    const la = afterLessonCompleted(afterLessonCompleted(fresh, localDate(first, "America/Los_Angeles")), localDate(second, "America/Los_Angeles"));
    expect(la.currentStreak).toBe(2);

    // Kolkata (UTC+5:30): 01:30 on 2 March, then 18:30 on 2 March: the same day.
    const kolkata = afterLessonCompleted(afterLessonCompleted(fresh, localDate(first, "Asia/Kolkata")), localDate(second, "Asia/Kolkata"));
    expect(kolkata.currentStreak).toBe(1);
  });

  it("shows 0 in one zone and the streak in another at the same instant", () => {
    // Last lesson on 1 March (local). At 2026-03-02T23:30Z it's 3 March in Auckland, 2 March in LA.
    const s = state(5, "2026-03-01");
    const now = new Date("2026-03-02T23:30:00Z");
    expect(displayedStreak(s, localDate(now, "Pacific/Auckland")).current).toBe(0);
    expect(displayedStreak(s, localDate(now, "America/Los_Angeles")).current).toBe(5);
  });
});
