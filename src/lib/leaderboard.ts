import { db } from "@/lib/db";
import { rankEntries, weekRange, type Leaderboard, type WeeklyTotal } from "@/lib/game/leaderboard";
import { localDate, toDbDate } from "@/lib/game/time";
import type { User } from "@/generated/prisma/client";

// This week's leaderboard for the viewer's course (DECISIONS.md §13): XP from
// lessons and review, Monday to Sunday in the viewer's time zone. Only first
// names leave this file (rankEntries drops the rest).

export type WeeklyLeaderboard = Leaderboard & { weekStart: string; weekEnd: string };

type Viewer = Pick<User, "id" | "courseId" | "timeZone">;

export async function getLeaderboard(viewer: Viewer, now: Date = new Date()): Promise<WeeklyLeaderboard> {
  const { start, end } = weekRange(localDate(now, viewer.timeZone));
  // Fine for this app's size: one row per learner with XP this week, using the date index.
  const sums = await db.dailyActivity.groupBy({
    by: ["userId"],
    where: { date: { gte: toDbDate(start), lte: toDbDate(end) }, user: { courseId: viewer.courseId } },
    _sum: { xpEarned: true },
  });
  const learners = await db.user.findMany({
    where: { id: { in: sums.map((sum) => sum.userId) } },
    select: { id: true, name: true, isSample: true },
  });
  const byId = new Map(learners.map((learner) => [learner.id, learner]));

  const totals: WeeklyTotal[] = sums.flatMap((sum) => {
    const learner = byId.get(sum.userId);
    return learner ? [{ userId: learner.id, name: learner.name, isSample: learner.isSample, xp: sum._sum.xpEarned ?? 0 }] : [];
  });
  return { weekStart: start, weekEnd: end, ...rankEntries(totals, viewer.id) };
}
