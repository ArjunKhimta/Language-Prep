import { describe, expect, it } from "vitest";
import { accuracy, lessonXp } from "@/lib/game/xp";

describe("lesson XP", () => {
  it("gives 1 per correct answer, the lesson reward, and 5 for a perfect lesson", () => {
    expect(lessonXp({ correctCount: 8, totalCount: 8, xpReward: 10 })).toEqual({
      correct: 8,
      completion: 10,
      perfectBonus: 5,
      total: 23,
    });
  });

  it("gives no perfect bonus with any wrong answer", () => {
    expect(lessonXp({ correctCount: 7, totalCount: 8, xpReward: 10 })).toEqual({
      correct: 7,
      completion: 10,
      perfectBonus: 0,
      total: 17,
    });
  });

  it("gives no perfect bonus after a hint, but keeps everything else", () => {
    expect(lessonXp({ correctCount: 8, totalCount: 8, xpReward: 10, hintsUsed: 1 })).toEqual({
      correct: 8,
      completion: 10,
      perfectBonus: 0,
      total: 18,
    });
    expect(lessonXp({ correctCount: 8, totalCount: 8, xpReward: 10, hintsUsed: 0 }).perfectBonus).toBe(5);
  });

  it("doesn't change a lesson with mistakes when a hint is used", () => {
    expect(lessonXp({ correctCount: 7, totalCount: 8, xpReward: 10, hintsUsed: 2 }).total).toBe(17);
  });

  it("still gives the lesson reward with no correct answers", () => {
    expect(lessonXp({ correctCount: 0, totalCount: 8, xpReward: 10 }).total).toBe(10);
  });

  it("never counts more correct answers than exercises", () => {
    expect(lessonXp({ correctCount: 12, totalCount: 8, xpReward: 10 }).correct).toBe(8);
  });

  it("gives no perfect bonus for an empty lesson", () => {
    expect(lessonXp({ correctCount: 0, totalCount: 0, xpReward: 10 }).perfectBonus).toBe(0);
  });
});

describe("accuracy", () => {
  it("is the share of correct answers", () => {
    expect(accuracy(6, 8)).toBe(0.75);
    expect(accuracy(8, 8)).toBe(1);
    expect(accuracy(0, 8)).toBe(0);
  });

  it("is 0 with no exercises and never above 1", () => {
    expect(accuracy(0, 0)).toBe(0);
    expect(accuracy(9, 8)).toBe(1);
  });
});
