// Daily goal progress (DECISIONS.md §8). Pure functions, no database.
// Today's XP comes from DailyActivity for the user's local date, and includes
// lesson replays and (from M5) review practice.

export type DailyGoal = {
  goal: number;
  todayXp: number;
  met: boolean;
  /** True only when this lesson took today's XP from below the goal to at or above it. */
  justMet: boolean;
  /** 0–100, for a progress bar. */
  percent: number;
};

export function dailyGoal(todayXp: number, goal: number, xpBefore: number = todayXp): DailyGoal {
  const safeGoal = Math.max(1, goal);
  const met = todayXp >= safeGoal;
  return {
    goal: safeGoal,
    todayXp,
    met,
    justMet: met && xpBefore < safeGoal,
    percent: Math.min(100, Math.floor((todayXp / safeGoal) * 100)),
  };
}
