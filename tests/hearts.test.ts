import { describe, expect, it } from "vitest";
import { HEART_REFILL_MS, MAX_HEARTS, gainHeart, loseHeart, refillHearts } from "@/lib/game/hearts";

const HOUR = 60 * 60 * 1000;
const start = new Date("2026-03-01T08:00:00Z");
const at = (ms: number) => new Date(start.getTime() + ms);

describe("heart refill", () => {
  it("refills one heart every 4 hours", () => {
    expect(HEART_REFILL_MS).toBe(4 * HOUR);
    expect(MAX_HEARTS).toBe(5);
  });

  it("does nothing when hearts are already full", () => {
    const result = refillHearts({ hearts: 5, heartsUpdatedAt: start }, at(30 * HOUR));
    expect(result).toEqual({ hearts: 5, heartsUpdatedAt: start, nextHeartAt: null, changed: false });
  });

  it("gives nothing before 4 hours have passed", () => {
    const result = refillHearts({ hearts: 2, heartsUpdatedAt: start }, at(4 * HOUR - 1));
    expect(result).toMatchObject({ hearts: 2, changed: false });
    expect(result.heartsUpdatedAt).toEqual(start);
    expect(result.nextHeartAt).toEqual(at(4 * HOUR));
  });

  it("gives one heart at exactly 4 hours and moves the timer forward 4 hours", () => {
    const result = refillHearts({ hearts: 2, heartsUpdatedAt: start }, at(4 * HOUR));
    expect(result).toMatchObject({ hearts: 3, changed: true });
    expect(result.heartsUpdatedAt).toEqual(at(4 * HOUR));
    expect(result.nextHeartAt).toEqual(at(8 * HOUR));
  });

  it("keeps time left over towards the next heart", () => {
    // 9.5 hours: two hearts, and 1.5 hours already counted towards the third.
    const result = refillHearts({ hearts: 0, heartsUpdatedAt: start }, at(9.5 * HOUR));
    expect(result.hearts).toBe(2);
    expect(result.heartsUpdatedAt).toEqual(at(8 * HOUR));
    expect(result.nextHeartAt).toEqual(at(12 * HOUR));
  });

  it("stops at 5 hearts however long it has been", () => {
    const result = refillHearts({ hearts: 1, heartsUpdatedAt: start }, at(100 * HOUR));
    expect(result).toMatchObject({ hearts: 5, nextHeartAt: null, changed: true });
    // The timer stops at the moment the last heart arrived (4 refills).
    expect(result.heartsUpdatedAt).toEqual(at(16 * HOUR));
  });

  it("refills from zero", () => {
    expect(refillHearts({ hearts: 0, heartsUpdatedAt: start }, at(4 * HOUR)).hearts).toBe(1);
  });

  it("ignores a clock that is behind the last update", () => {
    const result = refillHearts({ hearts: 3, heartsUpdatedAt: start }, at(-2 * HOUR));
    expect(result).toMatchObject({ hearts: 3, changed: false });
  });

  it("corrects out-of-range values", () => {
    expect(refillHearts({ hearts: 7, heartsUpdatedAt: start }, start)).toMatchObject({ hearts: 5, changed: true });
    expect(refillHearts({ hearts: -1, heartsUpdatedAt: start }, start)).toMatchObject({ hearts: 0, changed: true });
  });
});

describe("losing a heart", () => {
  it("starts the refill timer when dropping from full", () => {
    const now = at(10 * HOUR);
    const result = loseHeart({ hearts: 5, heartsUpdatedAt: start }, now);
    expect(result.hearts).toBe(4);
    expect(result.heartsUpdatedAt).toEqual(now);
    expect(result.nextHeartAt).toEqual(at(14 * HOUR));
  });

  it("keeps a running timer going", () => {
    const result = loseHeart({ hearts: 3, heartsUpdatedAt: start }, at(1 * HOUR));
    expect(result.hearts).toBe(2);
    expect(result.heartsUpdatedAt).toEqual(start);
    expect(result.nextHeartAt).toEqual(at(4 * HOUR));
  });

  it("applies any refill first", () => {
    // 3 hearts, 5 hours later: refill to 4 (timer moves to +4h), then lose one.
    const result = loseHeart({ hearts: 3, heartsUpdatedAt: start }, at(5 * HOUR));
    expect(result.hearts).toBe(3);
    expect(result.heartsUpdatedAt).toEqual(at(4 * HOUR));
  });

  it("restarts the timer if the refill had filled hearts back up", () => {
    const now = at(30 * HOUR);
    const result = loseHeart({ hearts: 1, heartsUpdatedAt: start }, now);
    expect(result.hearts).toBe(4);
    expect(result.heartsUpdatedAt).toEqual(now);
  });

  it("never goes below zero", () => {
    const result = loseHeart({ hearts: 0, heartsUpdatedAt: start }, at(1 * HOUR));
    expect(result.hearts).toBe(0);
    expect(result.heartsUpdatedAt).toEqual(start);
  });

  it("takes the last heart", () => {
    expect(loseHeart({ hearts: 1, heartsUpdatedAt: start }, at(1 * HOUR)).hearts).toBe(0);
  });
});

describe("gaining a heart in review", () => {
  it("fills the last heart and stops the timer", () => {
    expect(gainHeart({ hearts: 4, heartsUpdatedAt: start }, at(HOUR))).toEqual({
      hearts: 5,
      heartsUpdatedAt: start,
      nextHeartAt: null,
      gained: true,
    });
  });

  it("keeps the running timer when hearts are still below 5", () => {
    expect(gainHeart({ hearts: 2, heartsUpdatedAt: start }, at(HOUR))).toEqual({
      hearts: 3,
      heartsUpdatedAt: start,
      nextHeartAt: at(4 * HOUR),
      gained: true,
    });
  });

  it("gains nothing at 5 hearts", () => {
    expect(gainHeart({ hearts: 5, heartsUpdatedAt: start }, at(HOUR))).toMatchObject({ hearts: 5, nextHeartAt: null, gained: false });
  });

  it("works from 0, the out-of-hearts case", () => {
    expect(gainHeart({ hearts: 0, heartsUpdatedAt: start }, at(HOUR))).toMatchObject({ hearts: 1, nextHeartAt: at(4 * HOUR), gained: true });
  });

  it("applies a due refill first, then adds the review heart", () => {
    // 2 hearts, 4h1m later: the refill makes 3 (timer moves on 4h), review makes 4.
    expect(gainHeart({ hearts: 2, heartsUpdatedAt: start }, at(4 * HOUR + 60_000))).toEqual({
      hearts: 4,
      heartsUpdatedAt: at(4 * HOUR),
      nextHeartAt: at(8 * HOUR),
      gained: true,
    });
  });

  it("gains nothing when a due refill has already filled the hearts", () => {
    expect(gainHeart({ hearts: 4, heartsUpdatedAt: start }, at(4 * HOUR))).toMatchObject({ hearts: 5, gained: false });
  });
});
