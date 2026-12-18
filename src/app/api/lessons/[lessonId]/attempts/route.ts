import { learnSchema } from "@/lib/content/schema";
import { db } from "@/lib/db";
import { jsonError, requireUser } from "@/lib/api";
import { toClientExercise } from "@/lib/exercises";
import { refreshHearts } from "@/lib/hearts-db";
import { findLesson, getPath, lockedMessage } from "@/lib/path";

// Start a lesson. Refused if the lesson is locked or the user has 0 hearts
// (DECISIONS.md §5). Returns the exercises without their answers, and the
// Learn step's cards and tip (§10), which are meant to be seen.
export async function POST(_request: Request, ctx: RouteContext<"/api/lessons/[lessonId]/attempts">) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (!user.courseId) return jsonError(409, "Finish onboarding first");

  const { lessonId } = await ctx.params;
  const path = await getPath({ id: user.id, courseId: user.courseId });
  const lesson = path ? findLesson(path, lessonId) : null;
  if (!lesson) return jsonError(404, "Lesson not found");

  if (lesson.status === "locked") {
    return Response.json({ error: `This lesson is locked. ${lockedMessage(lesson)}`, code: "LOCKED" }, { status: 403 });
  }

  const hearts = await refreshHearts(user);
  if (hearts.hearts <= 0) {
    return Response.json(
      {
        error: "You're out of hearts. Wait for one to refill, or practise your review queue to earn one back.",
        code: "NO_HEARTS",
        nextHeartAt: hearts.nextHeartAt,
      },
      { status: 409 },
    );
  }

  const [exercises, stored] = await Promise.all([
    db.exercise.findMany({
      where: { lessonId: lesson.id },
      orderBy: { order: "asc" },
      select: { id: true, order: true, type: true, prompt: true, data: true },
    }),
    db.lesson.findUnique({ where: { id: lesson.id }, select: { learn: true } }),
  ]);
  // A lesson without valid cards (e.g. not re-seeded yet) starts on the exercises.
  const learn = learnSchema.safeParse(stored?.learn);

  const attempt = await db.lessonAttempt.create({
    data: { userId: user.id, lessonId: lesson.id, totalCount: exercises.length },
    select: { id: true },
  });

  return Response.json(
    {
      attemptId: attempt.id,
      lesson: { id: lesson.id, title: lesson.title, unitTitle: lesson.unitTitle },
      hearts: hearts.hearts,
      exercises: exercises.map((exercise) => toClientExercise(exercise)),
      learn: learn.success ? learn.data : null,
      firstTime: lesson.status !== "completed",
    },
    { status: 201 },
  );
}
