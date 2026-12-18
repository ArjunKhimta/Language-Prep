import { db } from "@/lib/db";
import { exerciseStats, type ExerciseStats } from "./stats";

// Lesson content as the admin panel sees it: everything, answers included.
// Only admin pages and admin API routes (which check the role) call this.

export type { AdminExercise, AdminLesson } from "./export";

async function statsFor(exerciseIds: string[]): Promise<Map<string, ExerciseStats>> {
  const [answers, reviews] = await Promise.all([
    db.attemptAnswer.groupBy({
      by: ["exerciseId", "correct"],
      where: { exerciseId: { in: exerciseIds }, skipped: false },
      _count: { _all: true },
    }),
    db.reviewItem.groupBy({ by: ["exerciseId"], where: { exerciseId: { in: exerciseIds } }, _count: { _all: true } }),
  ]);
  return exerciseStats(
    answers.map((a) => ({ exerciseId: a.exerciseId, correct: a.correct, count: a._count._all })),
    reviews.map((r) => ({ exerciseId: r.exerciseId, count: r._count._all })),
  );
}

const exerciseSelect = { id: true, order: true, type: true, prompt: true, data: true } as const;

/** Every available course's units and lessons, with completions and each exercise's stats. */
export async function getAdminOverview() {
  const courses = await db.course.findMany({
    where: { isAvailable: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      units: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          order: true,
          title: true,
          lessons: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              title: true,
              xpReward: true,
              _count: { select: { progress: true } },
              exercises: { orderBy: { order: "asc" }, select: exerciseSelect },
            },
          },
        },
      },
    },
  });
  const exerciseIds = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises.map((e) => e.id))));
  return { courses, stats: await statsFor(exerciseIds) };
}

/** One lesson in full, with its unit and each exercise's stats, or null. */
export async function getAdminLesson(lessonId: string) {
  const lesson = await db.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      unitId: true,
      order: true,
      title: true,
      xpReward: true,
      learn: true,
      unit: { select: { order: true, title: true, course: { select: { name: true } } } },
      _count: { select: { progress: true } },
      exercises: { orderBy: { order: "asc" }, select: exerciseSelect },
    },
  });
  if (!lesson) return null;
  return { lesson, stats: await statsFor(lesson.exercises.map((e) => e.id)) };
}
