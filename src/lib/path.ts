import { db } from "@/lib/db";
import { EXERCISE_TYPES } from "@/lib/exercises";
import { learnSchema, type ExerciseTypeName } from "@/lib/content/schema";
import { lessonStatuses, type LessonStatus } from "@/lib/game/unlock";

// The learning path for one user: units, lessons, exercise counts and types,
// and each lesson's status. Used by GET /api/path, the /learn page, the lesson
// page and the endpoint that starts a lesson.

export type PathLesson = {
  id: string;
  order: number;
  title: string;
  xpReward: number;
  status: LessonStatus;
  exerciseCount: number;
  exerciseTypes: ExerciseTypeName[];
  /** Word cards in the Learn step before the exercises (0 if the lesson has none). */
  newWordCount: number;
};

export type PathUnit = { id: string; order: number; title: string; lessons: PathLesson[] };

export type LearningPath = {
  course: { id: string; name: string };
  units: PathUnit[];
};

export async function getPath(user: { id: string; courseId: string }): Promise<LearningPath | null> {
  const [course, progress] = await Promise.all([
    db.course.findUnique({
      where: { id: user.courseId },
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
              select: { id: true, order: true, title: true, xpReward: true, learn: true, exercises: { select: { type: true } } },
            },
          },
        },
      },
    }),
    db.lessonProgress.findMany({
      where: { userId: user.id, lesson: { unit: { courseId: user.courseId } } },
      select: { lessonId: true },
    }),
  ]);
  if (!course) return null;

  const orderedIds = course.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.id));
  const statuses = lessonStatuses(orderedIds, new Set(progress.map((row) => row.lessonId)));

  return {
    course: { id: course.id, name: course.name },
    units: course.units.map((unit) => ({
      id: unit.id,
      order: unit.order,
      title: unit.title,
      lessons: unit.lessons.map((lesson) => {
        const types = new Set(lesson.exercises.map((exercise) => exercise.type));
        return {
          id: lesson.id,
          order: lesson.order,
          title: lesson.title,
          xpReward: lesson.xpReward,
          status: statuses.get(lesson.id) ?? "locked",
          exerciseCount: lesson.exercises.length,
          exerciseTypes: EXERCISE_TYPES.filter((type) => types.has(type)),
          newWordCount: learnSchema.safeParse(lesson.learn).data?.cards.length ?? 0,
        };
      }),
    })),
  };
}

/** The lesson after this one in course order (unit, then lesson), or null if it's the last. */
export async function getNextLessonId(lessonId: string): Promise<string | null> {
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, select: { unit: { select: { courseId: true } } } });
  if (!lesson) return null;
  const ordered = await db.lesson.findMany({
    where: { unit: { courseId: lesson.unit.courseId } },
    orderBy: [{ unit: { order: "asc" } }, { order: "asc" }],
    select: { id: true },
  });
  const index = ordered.findIndex((l) => l.id === lessonId);
  return index >= 0 && index + 1 < ordered.length ? ordered[index + 1].id : null;
}

export type FoundLesson = PathLesson & {
  unitTitle: string;
  /** The lesson before this one in course order: the one to finish to unlock it. */
  previous: { id: string; title: string } | null;
};

export function findLesson(path: LearningPath, lessonId: string): FoundLesson | null {
  const ordered = path.units.flatMap((unit) => unit.lessons.map((lesson) => ({ lesson, unitTitle: unit.title })));
  const index = ordered.findIndex((entry) => entry.lesson.id === lessonId);
  if (index === -1) return null;
  const before = index > 0 ? ordered[index - 1].lesson : null;
  return {
    ...ordered[index].lesson,
    unitTitle: ordered[index].unitTitle,
    previous: before ? { id: before.id, title: before.title } : null,
  };
}

/** "Finish “Food and drinks” first." for a locked lesson. */
export function lockedMessage(lesson: FoundLesson): string {
  return lesson.previous ? `Finish “${lesson.previous.title}” first.` : "Finish the lesson before it first.";
}
