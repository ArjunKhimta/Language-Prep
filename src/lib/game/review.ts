// The review queue's Leitner boxes (DECISIONS.md §9). Pure functions, no database.
//
// - A correct answer moves the item up one box; the next due date is 1 day
//   (box 2), 3 days (box 3), 7 days (box 4) or 14 days (box 5) later.
// - A correct answer in box 5 removes the item from the queue.
// - A wrong answer sends it back to box 1, due straight away.

export const MIN_BOX = 1;
export const MAX_BOX = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Days until an item that has just moved into a box is due again. */
export const REVIEW_INTERVAL_DAYS: Readonly<Record<2 | 3 | 4 | 5, number>> = { 2: 1, 3: 3, 4: 7, 5: 14 };

export type ReviewMove = { action: "move"; box: number; dueAt: Date } | { action: "remove" };

export function afterReviewAnswer(item: { box: number }, correct: boolean, now: Date): ReviewMove {
  if (!correct) return { action: "move", box: MIN_BOX, dueAt: now };

  // Out-of-range boxes (which the database shouldn't hold) are clamped first.
  const box = Math.min(MAX_BOX, Math.max(MIN_BOX, Math.trunc(item.box)));
  if (box >= MAX_BOX) return { action: "remove" };

  const next = (box + 1) as 2 | 3 | 4 | 5;
  return { action: "move", box: next, dueAt: new Date(now.getTime() + REVIEW_INTERVAL_DAYS[next] * DAY_MS) };
}

export function isDue(item: { dueAt: Date }, now: Date): boolean {
  return item.dueAt.getTime() <= now.getTime();
}
