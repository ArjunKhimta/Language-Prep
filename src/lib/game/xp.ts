// XP for a lesson (DECISIONS.md §8). Pure functions, no database.
// 1 XP per correct answer, plus the lesson's xpReward when it's completed,
// plus 5 for a perfect lesson with no hints used. A failed lesson earns
// nothing, and the Learn step before the exercises earns nothing either.
// A skipped speaking exercise ("Can't speak now") is neither right nor wrong:
// it earns nothing and counts against neither accuracy nor the perfect bonus.

export const XP_PER_CORRECT_ANSWER = 1;
export const PERFECT_LESSON_BONUS = 5;
export const XP_PER_CORRECT_REVIEW = 1;

export type LessonXp = { correct: number; completion: number; perfectBonus: number; total: number };

export function lessonXp({
  correctCount,
  totalCount,
  xpReward,
  hintsUsed = 0,
  skippedCount = 0,
}: {
  correctCount: number;
  totalCount: number;
  xpReward: number;
  /** Exercises a hint was shown for. Any hint cancels the perfect bonus. */
  hintsUsed?: number;
  /** Speaking exercises skipped with "Can't speak now". */
  skippedCount?: number;
}): LessonXp {
  const counted = totalCount - skippedCount;
  const correct = Math.max(0, Math.min(correctCount, counted)) * XP_PER_CORRECT_ANSWER;
  const perfect = counted > 0 && correctCount >= counted;
  const perfectBonus = perfect && hintsUsed === 0 ? PERFECT_LESSON_BONUS : 0;
  return { correct, completion: xpReward, perfectBonus, total: correct + xpReward + perfectBonus };
}

/** Share of correct answers, from 0 to 1. Pass the total without skipped exercises. */
export function accuracy(correctCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Math.max(0, Math.min(1, correctCount / totalCount));
}
