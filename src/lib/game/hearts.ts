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

/**
 * A correct review answer (DECISIONS.md §8): refill first, then add one heart
 * (never above 5). Reaching 5 stops the timer; otherwise the running timer
 * carries on, so a review heart doesn't reset the wait for the next free one.
 */
export function gainHeart(state: HeartState, now: Date): Omit<RefilledHearts, "changed"> & { gained: boolean } {
  const refilled = refillHearts(state, now);
  if (refilled.hearts >= MAX_HEARTS) {
    return { hearts: MAX_HEARTS, heartsUpdatedAt: refilled.heartsUpdatedAt, nextHeartAt: null, gained: false };
  }
  const hearts = refilled.hearts + 1;
  return {
    hearts,
    heartsUpdatedAt: refilled.heartsUpdatedAt,
    nextHeartAt: hearts >= MAX_HEARTS ? null : new Date(refilled.heartsUpdatedAt.getTime() + HEART_REFILL_MS),
    gained: true,
  };
}

/**
 * A wrong answer in a lesson: refill first, then take one heart (never below 0).
 * Dropping from full starts the refill timer now; otherwise the running timer
 * carries on.
 */
export function loseHeart(state: HeartState, now: Date): Omit<RefilledHearts, "changed"> {
  const refilled = refillHearts(state, now);
  if (refilled.hearts <= 0) {
    return { hearts: 0, heartsUpdatedAt: refilled.heartsUpdatedAt, nextHeartAt: refilled.nextHeartAt };
  }
  const heartsUpdatedAt = refilled.hearts >= MAX_HEARTS ? now : refilled.heartsUpdatedAt;
  return {
    hearts: refilled.hearts - 1,
    heartsUpdatedAt,
    nextHeartAt: new Date(heartsUpdatedAt.getTime() + HEART_REFILL_MS),
  };
}
