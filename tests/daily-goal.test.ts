import { describe, expect, it } from "vitest";
import { dailyGoal } from "@/lib/game/daily-goal";

describe("daily goal", () => {
  it("is not met below the goal", () => {
    expect(dailyGoal(23, 30)).toEqual({ goal: 30, todayXp: 23, met: false, justMet: false, percent: 76 });
  });

  it("is met exactly at the goal", () => {
    expect(dailyGoal(30, 30)).toMatchObject({ met: true, percent: 100 });
  });

  it("is met above the goal, with the bar capped at 100%", () => {
    expect(dailyGoal(46, 30)).toMatchObject({ met: true, percent: 100 });
  });

  it("is 'just met' only by the lesson that crosses it", () => {
    expect(dailyGoal(46, 30, 23).justMet).toBe(true);
    expect(dailyGoal(30, 30, 29).justMet).toBe(true);
    expect(dailyGoal(69, 30, 46).justMet).toBe(false); // already met before
    expect(dailyGoal(28, 30, 10).justMet).toBe(false); // still not met
    expect(dailyGoal(46, 30).justMet).toBe(false); // no "before" given
  });

  it("starts at 0", () => {
    expect(dailyGoal(0, 10)).toMatchObject({ met: false, percent: 0 });
  });
});
