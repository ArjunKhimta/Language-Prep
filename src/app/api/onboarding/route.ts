import { db } from "@/lib/db";
import { jsonError, parseBody, requireUser } from "@/lib/api";
import { setSessionCookie } from "@/lib/auth/current-user";
import { onboardingSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (user.courseId !== null) return jsonError(409, "Onboarding is already done");

  const input = await parseBody(request, onboardingSchema);
  if (input instanceof Response) return input;

  const course = await db.course.findUnique({ where: { id: input.courseId } });
  if (!course) return jsonError(400, "Unknown course");
  if (!course.isAvailable) return jsonError(400, `${course.name} is coming soon and can't be picked yet`);

  // Only update if onboarding still isn't done, in case of a double submit.
  const { count } = await db.user.updateMany({
    where: { id: user.id, courseId: null },
    data: { courseId: course.id, dailyXpGoal: input.dailyXpGoal, timeZone: input.timeZone },
  });
  if (count === 0) return jsonError(409, "Onboarding is already done");

  // Re-issue the session so the proxy knows onboarding is done.
  await setSessionCookie({ userId: user.id, onboarded: true });
  return Response.json({ ok: true });
}
