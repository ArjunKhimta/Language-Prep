// Daily XP goal options from DECISIONS.md §8. No server-only imports here,
// so the onboarding form can use it in the browser.

export const DAILY_XP_GOALS = [10, 20, 30, 50] as const;
export type DailyXpGoal = (typeof DAILY_XP_GOALS)[number];

export const GOAL_LABELS: Record<DailyXpGoal, string> = {
  10: "Casual",
  20: "Regular",
  30: "Serious",
  50: "Intense",
};
