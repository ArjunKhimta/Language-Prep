import { addDays, type LocalDate } from "./time";

// The daily streak (DECISIONS.md §8). Pure functions, no database.
// A streak day is a day, in the user's own time zone, with at least one
// completed lesson. Review practice and failed lessons don't count.

export type StreakState = {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: LocalDate | null;
};

/**
 * After completing a lesson on `today`: the same day changes nothing, the day
 * after the last active day adds 1, and anything later starts again at 1.
 */
export function afterLessonCompleted(state: StreakState, today: LocalDate): StreakState & { extendedToday: boolean } {
  const last = state.lastActiveDate;
  // Already counted today. (A last active date after today, which shouldn't
  // happen, is treated the same way rather than breaking the streak.)
  if (last !== null && last >= today) {
    return { ...state, extendedToday: false };
  }
  const currentStreak = last === addDays(today, -1) ? state.currentStreak + 1 : 1;
  return {
    currentStreak,
    longestStreak: Math.max(state.longestStreak, currentStreak),
    lastActiveDate: today,
    extendedToday: true,
  };
}

/**
 * The streak to show on `today`. It shows 0 once a full day has been missed,
 * even though the stored value only resets at the next lesson.
 */
export function displayedStreak(state: StreakState, today: LocalDate): { current: number; activeToday: boolean } {
  const last = state.lastActiveDate;
  if (last === null) return { current: 0, activeToday: false };
  if (last >= today) return { current: state.currentStreak, activeToday: true };
  if (last === addDays(today, -1)) return { current: state.currentStreak, activeToday: false };
  return { current: 0, activeToday: false };
}
