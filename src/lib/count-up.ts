// The number shown while a counter runs from 0 up to `target` (results screen
// XP and accuracy). Pure, so it can be tested without a browser.

/** Ease-out cubic: fast at first, then settling onto the final number. */
export function countUpValue(target: number, elapsedMs: number, durationMs: number): number {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target;
  if (elapsedMs <= 0) return 0;
  const t = elapsedMs / durationMs;
  const eased = 1 - (1 - t) ** 3;
  return Math.min(target, Math.round(target * eased));
}
