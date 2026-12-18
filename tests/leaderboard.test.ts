import { describe, expect, it } from "vitest";
import { firstName, rankEntries, weekRange, type WeeklyTotal } from "@/lib/game/leaderboard";
import { localDate } from "@/lib/game/time";

describe("weekRange (Monday to Sunday)", () => {
  it("covers the week a midweek day falls in", () => {
    expect(weekRange("2026-12-18")).toEqual({ start: "2026-12-14", end: "2026-12-20" }); // a Friday
  });

  it("starts on Monday itself and ends on Sunday itself", () => {
    expect(weekRange("2026-12-14")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
    expect(weekRange("2026-12-20")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
  });

  it("moves to the next week from Sunday to Monday", () => {
    expect(weekRange("2026-12-21").start).toBe("2026-12-21");
  });

  it("runs across the turn of the year", () => {
    expect(weekRange("2027-01-01")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
  });

  it("uses each learner's own time zone: one moment, two different weeks", () => {
    const moment = new Date("2026-12-20T20:00:00Z"); // Sunday 21:00 in Berlin, Monday 05:00 in Tokyo
    expect(weekRange(localDate(moment, "Europe/Berlin")).start).toBe("2026-12-14");
    expect(weekRange(localDate(moment, "Asia/Tokyo")).start).toBe("2026-12-21");
  });
});

describe("firstName", () => {
  it("keeps only the first word", () => {
    expect(firstName("Anna Maria Schmidt")).toBe("Anna");
    expect(firstName("  Tom   Baker ")).toBe("Tom");
    expect(firstName("Tomás")).toBe("Tomás");
  });

  it("caps long names at 20 characters", () => {
    expect(firstName("Maximiliana-Josephina-Theresa")).toBe("Maximiliana-Josephin");
  });

  it("never shows an empty name", () => {
    expect(firstName("   ")).toBe("Learner");
  });
});

const total = (userId: string, xp: number, name = userId, isSample = false): WeeklyTotal => ({ userId, name, xp, isSample });

describe("rankEntries", () => {
  it("ranks by XP, highest first, with first names only", () => {
    const board = rankEntries([total("a", 10, "Ann Lee"), total("b", 30, "Ben Fox"), total("c", 20, "Cleo Day")], "a");
    expect(board.entries.map((e) => [e.rank, e.firstName, e.xp])).toEqual([
      [1, "Ben", 30],
      [2, "Cleo", 20],
      [3, "Ann", 10],
    ]);
    expect(JSON.stringify(board)).not.toMatch(/Lee|Fox|Day/);
  });

  it("gives equal XP the same rank (1, 2, 2, 4)", () => {
    const board = rankEntries([total("a", 40), total("b", 25), total("c", 25), total("d", 10)], "d");
    expect(board.entries.map((e) => e.rank)).toEqual([1, 2, 2, 4]);
    expect(board.you).toEqual({ rank: 4, xp: 10 });
  });

  it("leaves out learners with no XP this week", () => {
    const board = rankEntries([total("a", 5), total("b", 0)], "b");
    expect(board.entries).toHaveLength(1);
    expect(board.you).toBeNull();
    expect(board.yourRow).toBeNull();
  });

  it("shows the top 10, and adds your row when you're further down", () => {
    const totals = Array.from({ length: 15 }, (_, i) => total(`u${i}`, 100 - i));
    const board = rankEntries(totals, "u13");
    expect(board.entries).toHaveLength(10);
    expect(board.entries.some((e) => e.isYou)).toBe(false);
    expect(board.you).toEqual({ rank: 14, xp: 87 });
    expect(board.yourRow).toMatchObject({ rank: 14, isYou: true });
  });

  it("doesn't repeat your row when you're in the top 10", () => {
    const totals = Array.from({ length: 15 }, (_, i) => total(`u${i}`, 100 - i));
    const board = rankEntries(totals, "u2");
    expect(board.entries[2]).toMatchObject({ rank: 3, isYou: true });
    expect(board.yourRow).toBeNull();
  });

  it("keeps the sample label", () => {
    const board = rankEntries([total("s", 50, "Lena", true), total("me", 20)], "me");
    expect(board.entries[0]).toMatchObject({ firstName: "Lena", isSample: true });
    expect(board.entries[1]).toMatchObject({ isYou: true, isSample: false });
  });
});
