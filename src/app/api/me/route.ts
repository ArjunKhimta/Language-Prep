import { db } from "@/lib/db";
import { requireUser } from "@/lib/api";
import { getProgressSummary } from "@/lib/me";

// The current user (DECISIONS.md §5): XP, hearts after refill, the streak as
// shown today, today's XP against the daily goal, and onboarding status.
export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;

  const [course, summary] = await Promise.all([
    user.courseId ? db.course.findUnique({ where: { id: user.courseId }, select: { id: true, name: true } }) : null,
    getProgressSummary(user),
  ]);

  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    onboarded: user.courseId !== null,
    course,
    timeZone: user.timeZone,
    totalXp: summary.totalXp,
    hearts: summary.hearts,
    streak: summary.streak,
    dailyGoal: summary.dailyGoal,
  });
}
