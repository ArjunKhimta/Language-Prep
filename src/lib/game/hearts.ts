// Heart refill (DECISIONS.md §8). Pure functions, no database.
//
// - At most 5 hearts. One heart refills every 4 hours.
// - The timer starts when hearts drop below 5 (the answer endpoint sets
//   heartsUpdatedAt then) and keeps running: losing more hearts doesn't reset it.
// - Each refill moves heartsUpdatedAt forward by 4 hours, so time left over
//   counts towards the next heart.

export const MAX_HEARTS = 5;
export const HEART_REFILL_MS = 4 * 60 * 60 * 1000;

export type HeartState = { hearts: number; heartsUpdatedAt: Date };
export type RefilledHearts = HeartState & {
  /** When the next heart arrives, or null when hearts are full. */
  nextHeartAt: Date | null;
  /** Whether anything changed and needs saving. */
  changed: boolean;
};

export function refillHearts(state: HeartState, now: Date): RefilledHearts {
  const current = Math.min(MAX_HEARTS, Math.max(0, state.hearts));

  if (current >= MAX_HEARTS) {
    return { hearts: MAX_HEARTS, heartsUpdatedAt: state.heartsUpdatedAt, nextHeartAt: null, changed: current !== state.hearts };
  }

  // A clock that runs behind heartsUpdatedAt refills nothing.
  const elapsed = Math.max(0, now.getTime() - state.heartsUpdatedAt.getTime());
  const refills = Math.floor(elapsed / HEART_REFILL_MS);
  const gained = Math.min(refills, MAX_HEARTS - current);
  const hearts = current + gained;
  const heartsUpdatedAt = new Date(state.heartsUpdatedAt.getTime() + gained * HEART_REFILL_MS);

  return {
    hearts,
    heartsUpdatedAt,
    nextHeartAt: hearts >= MAX_HEARTS ? null : new Date(heartsUpdatedAt.getTime() + HEART_REFILL_MS),
    changed: hearts !== state.hearts,
  };
}
