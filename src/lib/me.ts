import { db } from "@/lib/db";
import { MAX_HEARTS } from "@/lib/game/hearts";
import { dailyGoal } from "@/lib/game/daily-goal";
import { displayedStreak } from "@/lib/game/streak";
import { fromDbDate, localDate, toDbDate } from "@/lib/game/time";
import { refreshHearts } from "@/lib/hearts-db";
import type { User } from "@/generated/prisma/client";

// A user's game state, worked out on the server in their own time zone
// (DECISIONS.md §8). Used by GET /api/me and the pages, so both always agree.

export type ProgressSummary = {
  totalXp: number;
  hearts: { current: number; max: number; nextHeartAt: string | null };
  streak: { current: number; longest: number; activeToday: boolean };
  dailyGoal: { goal: number; todayXp: number; met: boolean; percent: number };
  /** The user's "today", e.g. "2026-12-18". */
  today: string;
};

type SummaryUser = Pick<
  User,
  "id" | "totalXp" | "hearts" | "heartsUpdatedAt" | "currentStreak" | "longestStreak" | "lastActiveDate" | "timeZone" | "dailyXpGoal"
>;

export async function getProgressSummary(user: SummaryUser, now: Date = new Date()): Promise<ProgressSummary> {
  const today = localDate(now, user.timeZone);
  const [hearts, activity] = await Promise.all([
    refreshHearts(user, now), // saves the refill (§8: whenever the user is loaded)
    db.dailyActivity.findUnique({
      where: { userId_date: { userId: user.id, date: toDbDate(today) } },
      select: { xpEarned: true },
    }),
  ]);

  const streak = displayedStreak(
    {
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      lastActiveDate: user.lastActiveDate ? fromDbDate(user.lastActiveDate) : null,
    },
    today,
  );
  const goal = dailyGoal(activity?.xpEarned ?? 0, user.dailyXpGoal ?? 20);

  return {
    totalXp: user.totalXp,
    hearts: { current: hearts.hearts, max: MAX_HEARTS, nextHeartAt: hearts.nextHeartAt?.toISOString() ?? null },
    streak: { current: streak.current, longest: user.longestStreak, activeToday: streak.activeToday },
    dailyGoal: { goal: goal.goal, todayXp: goal.todayXp, met: goal.met, percent: goal.percent },
    today,
  };
}
