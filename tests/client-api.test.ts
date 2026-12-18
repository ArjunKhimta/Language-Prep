import { describe, expect, it } from "vitest";
import { formatWait, formatWaitShort } from "@/lib/client-api";

const now = new Date("2026-12-18T10:00:00Z");
const inMinutes = (m: number) => new Date(now.getTime() + m * 60_000);

describe("formatWait", () => {
  it("writes the wait out in full", () => {
    expect(formatWait(inMinutes(192), now)).toBe("in 3 h 12 min");
    expect(formatWait(inMinutes(240), now)).toBe("in 4 h");
    expect(formatWait(inMinutes(25), now)).toBe("in 25 min");
    expect(formatWait(inMinutes(-1), now)).toBe("now");
  });
});

describe("formatWaitShort (the hearts pill)", () => {
  it("says it's the next heart, in a few characters", () => {
    expect(formatWaitShort(inMinutes(192), now)).toBe("next 3h12m");
    expect(formatWaitShort(inMinutes(240), now)).toBe("next 4h");
    expect(formatWaitShort(inMinutes(25), now)).toBe("next 25m");
    expect(formatWaitShort(inMinutes(0), now)).toBe("next: now");
  });

  it("rounds part of a minute up, so it never says less time than is left", () => {
    expect(formatWaitShort(new Date(now.getTime() + 30_000), now)).toBe("next 1m");
  });

  it("fits the narrow pill: at most 10 characters for any wait up to 4 hours", () => {
    for (let m = 1; m <= 240; m++) expect(formatWaitShort(inMinutes(m), now).length).toBeLessThanOrEqual(10);
  });
});
