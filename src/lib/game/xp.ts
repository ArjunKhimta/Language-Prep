// XP for a lesson (DECISIONS.md §8). Pure functions, no database.
// 1 XP per correct answer, plus the lesson's xpReward when it's completed,
// plus 5 for a perfect lesson with no hints used. A failed lesson earns
// nothing, and the Learn step before the exercises earns nothing either.

export const XP_PER_CORRECT_ANSWER = 1;
export const PERFECT_LESSON_BONUS = 5;
export const XP_PER_CORRECT_REVIEW = 1;

export type LessonXp = { correct: number; completion: number; perfectBonus: number; total: number };

export function lessonXp({
  correctCount,
  totalCount,
  xpReward,
  hintsUsed = 0,
}: {
  correctCount: number;
  totalCount: number;
  xpReward: number;
  /** Exercises a hint was shown for. Any hint cancels the perfect bonus. */
  hintsUsed?: number;
}): LessonXp {
  const correct = Math.max(0, Math.min(correctCount, totalCount)) * XP_PER_CORRECT_ANSWER;
  const perfect = totalCount > 0 && correctCount >= totalCount;
  const perfectBonus = perfect && hintsUsed === 0 ? PERFECT_LESSON_BONUS : 0;
  return { correct, completion: xpReward, perfectBonus, total: correct + xpReward + perfectBonus };
}

/** Share of correct answers, from 0 to 1. */
export function accuracy(correctCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Math.max(0, Math.min(1, correctCount / totalCount));
}
