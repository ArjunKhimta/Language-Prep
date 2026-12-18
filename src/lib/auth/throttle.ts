import { createHmac } from "node:crypto";

// Login rate limiting (DECISIONS.md §6). Pure functions; the login route keeps
// the state in the LoginThrottle table.
//
// At most 10 failed logins per client IP + email in a 15-minute window. Keyed
// on both, not the email alone: the demo login is public, so an email-only
// lockout would let anyone lock reviewers out of it.

export const LOGIN_MAX_FAILURES = 10;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export type ThrottleState = { failures: number; windowStart: Date };

/** The client's IP: the first x-forwarded-for entry (set by Vercel), then x-real-ip. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

/** An HMAC of IP + email, so the table never holds either in readable form. */
export function throttleKey(ip: string, email: string, secret: string): string {
  return createHmac("sha256", secret).update(`${ip}\n${email.trim().toLowerCase()}`).digest("hex");
}

function windowOpen(state: ThrottleState, now: Date): boolean {
  return now.getTime() - state.windowStart.getTime() < LOGIN_WINDOW_MS;
}

/** Whether this IP + email may try now, and if not, how long until it can. */
export function checkThrottle(state: ThrottleState | null, now: Date): { locked: false } | { locked: true; retryAfterMs: number } {
  if (!state || !windowOpen(state, now) || state.failures < LOGIN_MAX_FAILURES) return { locked: false };
  return { locked: true, retryAfterMs: state.windowStart.getTime() + LOGIN_WINDOW_MS - now.getTime() };
}

/** The state after one more failed login. A failure after the window has passed starts a new one. */
export function afterFailure(state: ThrottleState | null, now: Date): ThrottleState {
  if (!state || !windowOpen(state, now)) return { failures: 1, windowStart: now };
  return { failures: state.failures + 1, windowStart: state.windowStart };
}

/** "Too many attempts. Try again in 12 min." Always at least 1 minute. */
export function lockedMessage(retryAfterMs: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000));
  return `Too many attempts. Try again in ${minutes} min.`;
}
