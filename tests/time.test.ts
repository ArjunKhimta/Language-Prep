import { describe, expect, it } from "vitest";
import { addDays, atLocalTime, fromDbDate, localDate, toDbDate } from "@/lib/game/time";

describe("localDate", () => {
  it("gives different dates in different time zones at the same instant", () => {
    const instant = new Date("2026-03-01T23:30:00Z");
    expect(localDate(instant, "UTC")).toBe("2026-03-01");
    expect(localDate(instant, "America/Los_Angeles")).toBe("2026-03-01"); // 15:30 on 1 March
    expect(localDate(instant, "Pacific/Auckland")).toBe("2026-03-02"); // 12:30 on 2 March
    expect(localDate(instant, "Asia/Kolkata")).toBe("2026-03-02"); // 05:00 on 2 March
  });

  it("changes date exactly at local midnight", () => {
    // Berlin is UTC+1 in winter: midnight is 23:00 UTC the day before.
    expect(localDate(new Date("2026-01-14T22:59:59Z"), "Europe/Berlin")).toBe("2026-01-14");
    expect(localDate(new Date("2026-01-14T23:00:00Z"), "Europe/Berlin")).toBe("2026-01-15");
  });

  it("handles the daylight-saving change (Berlin, 29 March 2026)", () => {
    // Clocks go from 02:00 to 03:00 local; Berlin becomes UTC+2.
    expect(localDate(new Date("2026-03-28T23:30:00Z"), "Europe/Berlin")).toBe("2026-03-29");
    expect(localDate(new Date("2026-03-29T21:59:00Z"), "Europe/Berlin")).toBe("2026-03-29");
    expect(localDate(new Date("2026-03-29T22:00:00Z"), "Europe/Berlin")).toBe("2026-03-30");
  });

  it("treats a missing or unknown time zone as UTC", () => {
    const instant = new Date("2026-03-01T23:30:00Z");
    expect(localDate(instant, null)).toBe("2026-03-01");
    expect(localDate(instant, "Mars/Olympus_Mons")).toBe("2026-03-01");
  });
});

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("knows leap years", () => {
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
  });

  it("isn't affected by daylight saving, because dates have no time", () => {
    expect(addDays("2026-03-29", -1)).toBe("2026-03-28");
    expect(addDays("2026-10-25", 1)).toBe("2026-10-26");
  });

  it("rejects something that isn't a date", () => {
    expect(() => addDays("yesterday", 1)).toThrow();
  });
});

describe("database dates", () => {
  it("round-trips through midnight UTC", () => {
    expect(toDbDate("2026-12-18").toISOString()).toBe("2026-12-18T00:00:00.000Z");
    expect(fromDbDate(toDbDate("2028-02-29"))).toBe("2028-02-29");
  });
});

describe("atLocalTime", () => {
  it("finds the instant of a wall-clock time in a zone", () => {
    expect(atLocalTime("2026-12-17", 18, "Europe/Berlin").toISOString()).toBe("2026-12-17T17:00:00.000Z");
    expect(atLocalTime("2026-12-17", 18, "Asia/Kolkata").toISOString()).toBe("2026-12-17T12:30:00.000Z");
    expect(atLocalTime("2026-12-17", 18, "America/Los_Angeles").toISOString()).toBe("2026-12-18T02:00:00.000Z");
  });

  it("is right on both sides of a daylight-saving change", () => {
    expect(atLocalTime("2026-03-28", 18, "Europe/Berlin").toISOString()).toBe("2026-03-28T17:00:00.000Z"); // UTC+1
    expect(atLocalTime("2026-03-29", 18, "Europe/Berlin").toISOString()).toBe("2026-03-29T16:00:00.000Z"); // UTC+2
  });

  it("always lands on the asked-for local date", () => {
    for (const zone of ["UTC", "Pacific/Auckland", "America/Los_Angeles", "Asia/Kolkata", "Europe/Berlin"]) {
      for (const date of ["2026-03-29", "2026-10-25", "2026-12-17"]) {
        expect(localDate(atLocalTime(date, 18, zone), zone)).toBe(date);
      }
    }
  });
});
