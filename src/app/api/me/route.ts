import { db } from "@/lib/db";
import { requireUser } from "@/lib/api";

// M1 returns the stored values. M4 adds the hearts refill, the displayed
// streak and today's XP against the daily goal.
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const course = user.courseId
    ? await db.course.findUnique({ where: { id: user.courseId }, select: { id: true, name: true } })
    : null;

  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    onboarded: user.courseId !== null,
    course,
    dailyXpGoal: user.dailyXpGoal,
    timeZone: user.timeZone,
    totalXp: user.totalXp,
    hearts: user.hearts,
    currentStreak: user.currentStreak,
  });
}
