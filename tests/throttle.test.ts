import { describe, expect, it } from "vitest";
import {
  LOGIN_MAX_FAILURES,
  LOGIN_WINDOW_MS,
  afterFailure,
  checkThrottle,
  clientIp,
  lockedMessage,
  throttleKey,
  type ThrottleState,
} from "@/lib/auth/throttle";

const MIN = 60_000;
const t0 = new Date("2026-12-18T10:00:00Z");
const at = (minutes: number) => new Date(t0.getTime() + minutes * MIN);

/** `n` failures, 6 seconds apart from t0. */
function failures(n: number): ThrottleState | null {
  let state: ThrottleState | null = null;
  for (let i = 0; i < n; i++) state = afterFailure(state, at(i * 0.1));
  return state;
}

describe("login rate limiting", () => {
  it("allows 10 failed tries in 15 minutes, as in DECISIONS §6", () => {
    expect(LOGIN_MAX_FAILURES).toBe(10);
    expect(LOGIN_WINDOW_MS).toBe(15 * MIN);
    expect(checkThrottle(failures(9), at(1))).toEqual({ locked: false });
  });

  it("locks after the 10th failure until the window is over", () => {
    const state = failures(10)!;
    expect(checkThrottle(state, at(1))).toEqual({ locked: true, retryAfterMs: 14 * MIN });
    expect(checkThrottle(state, at(14.99)).locked).toBe(true);
    expect(checkThrottle(state, at(15))).toEqual({ locked: false });
  });

  it("starts a new window for a failure after the old one has run out", () => {
    const state = failures(10)!;
    expect(afterFailure(state, at(16))).toEqual({ failures: 1, windowStart: at(16) });
  });

  it("counts failures inside the window from its start", () => {
    const state = afterFailure({ failures: 3, windowStart: at(0) }, at(5));
    expect(state).toEqual({ failures: 4, windowStart: at(0) });
  });

  it("isn't locked with no failures at all", () => {
    expect(checkThrottle(null, t0)).toEqual({ locked: false });
  });
});

describe("the key", () => {
  const secret = "s".repeat(32);

  it("is per IP + email, so locking one pair doesn't lock the email for everyone", () => {
    const demo = "demo@langprep.app";
    expect(throttleKey("203.0.113.5", demo, secret)).not.toBe(throttleKey("198.51.100.7", demo, secret));
    expect(throttleKey("203.0.113.5", demo, secret)).not.toBe(throttleKey("203.0.113.5", "other@example.com", secret));
  });

  it("ignores case and spaces in the email", () => {
    expect(throttleKey("203.0.113.5", " Demo@LangPrep.app ", secret)).toBe(throttleKey("203.0.113.5", "demo@langprep.app", secret));
  });

  it("doesn't contain the IP or the email", () => {
    const key = throttleKey("203.0.113.5", "demo@langprep.app", secret);
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("203");
  });

  it("depends on the secret", () => {
    expect(throttleKey("203.0.113.5", "a@b.c", secret)).not.toBe(throttleKey("203.0.113.5", "a@b.c", "t".repeat(32)));
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }))).toBe("203.0.113.5");
  });

  it("falls back to x-real-ip, then 'unknown'", () => {
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("the message", () => {
  it("says how many minutes to wait, rounded up", () => {
    expect(lockedMessage(14 * MIN)).toBe("Too many attempts. Try again in 14 min.");
    expect(lockedMessage(14 * MIN + 1)).toBe("Too many attempts. Try again in 15 min.");
  });

  it("never says 0 minutes", () => {
    expect(lockedMessage(5_000)).toBe("Too many attempts. Try again in 1 min.");
  });
});
