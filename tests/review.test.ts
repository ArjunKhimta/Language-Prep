import { describe, expect, it } from "vitest";
import { REVIEW_INTERVAL_DAYS, afterReviewAnswer, isDue } from "@/lib/game/review";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-18T10:00:00Z");
const later = (days: number) => new Date(now.getTime() + days * DAY);

describe("a correct review answer", () => {
  it("uses the spacing from DECISIONS §9", () => {
    expect(REVIEW_INTERVAL_DAYS).toEqual({ 2: 1, 3: 3, 4: 7, 5: 14 });
  });

  it.each([
    [1, 2, 1],
    [2, 3, 3],
    [3, 4, 7],
    [4, 5, 14],
  ])("moves box %i up to box %i, due in %i day(s)", (from, to, days) => {
    expect(afterReviewAnswer({ box: from }, true, now)).toEqual({ action: "move", box: to, dueAt: later(days) });
  });

  it("removes an item answered correctly in box 5", () => {
    expect(afterReviewAnswer({ box: 5 }, true, now)).toEqual({ action: "remove" });
  });

  it("takes an item through every box and out of the queue in five correct answers", () => {
    let box = 1;
    const moves = [];
    for (let i = 0; i < 5; i++) {
      const move = afterReviewAnswer({ box }, true, now);
      moves.push(move.action);
      if (move.action === "move") box = move.box;
    }
    expect(moves).toEqual(["move", "move", "move", "move", "remove"]);
  });

  it("clamps a box outside 1–5", () => {
    expect(afterReviewAnswer({ box: 0 }, true, now)).toMatchObject({ box: 2 });
    expect(afterReviewAnswer({ box: 9 }, true, now)).toEqual({ action: "remove" });
  });
});

describe("a wrong review answer", () => {
  it.each([1, 2, 3, 4, 5])("sends box %i back to box 1, due now", (from) => {
    expect(afterReviewAnswer({ box: from }, false, now)).toEqual({ action: "move", box: 1, dueAt: now });
  });
});

describe("isDue", () => {
  it("is due exactly at its due time and after, not before", () => {
    expect(isDue({ dueAt: now }, now)).toBe(true);
    expect(isDue({ dueAt: now }, new Date(now.getTime() + 1))).toBe(true);
    expect(isDue({ dueAt: new Date(now.getTime() + 1) }, now)).toBe(false);
  });
});
