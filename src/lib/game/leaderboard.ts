// The weekly leaderboard (DECISIONS.md §13). Pure functions, no database.

import { addDays, type LocalDate } from "./time";

export const LEADERBOARD_SIZE = 10;
export const FIRST_NAME_MAX = 20;

/** Monday to Sunday of the week that `today` falls in. */
export function weekRange(today: LocalDate): { start: LocalDate; end: LocalDate } {
  const [year, month, day] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = Sunday
  const start = addDays(today, -((weekday + 6) % 7));
  return { start, end: addDays(start, 6) };
}

/** The first word of a name, so only first names are ever shown to other learners. */
export function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return [...first].slice(0, FIRST_NAME_MAX).join("") || "Learner";
}

export type WeeklyTotal = { userId: string; name: string; xp: number; isSample: boolean };

export type LeaderboardEntry = { rank: number; firstName: string; xp: number; isYou: boolean; isSample: boolean };

export type Leaderboard = {
  entries: LeaderboardEntry[];
  /** Your own place, or null when you have no XP this week. */
  you: { rank: number; xp: number } | null;
  /** Your row when you're outside the top `limit`, shown under the list. */
  yourRow: LeaderboardEntry | null;
};

/**
 * Ranks this week's totals, highest first. Equal XP shares a rank (1, 2, 2, 4);
 * within a tie, names in alphabetical order. Learners with 0 XP are left out.
 */
export function rankEntries(totals: WeeklyTotal[], viewerId: string, limit = LEADERBOARD_SIZE): Leaderboard {
  const sorted = totals
    .filter((total) => total.xp > 0)
    .map((total) => ({ ...total, firstName: firstName(total.name) }))
    .sort((a, b) => b.xp - a.xp || a.firstName.localeCompare(b.firstName) || a.userId.localeCompare(b.userId));

  const ranked: LeaderboardEntry[] = [];
  let you: Leaderboard["you"] = null;
  sorted.forEach((total, index) => {
    const rank = index > 0 && total.xp === sorted[index - 1].xp ? ranked[index - 1].rank : index + 1;
    const isYou = total.userId === viewerId;
    ranked.push({ rank, firstName: total.firstName, xp: total.xp, isYou, isSample: total.isSample });
    if (isYou) you = { rank, xp: total.xp };
  });

  const entries = ranked.slice(0, limit);
  const yourIndex = ranked.findIndex((entry) => entry.isYou);
  return { entries, you, yourRow: yourIndex >= limit ? ranked[yourIndex] : null };
}
