import type { ExerciseTypeName, LessonContent } from "@/lib/content/schema";

// Export JSON for the admin panel. Pure: no database.

export type AdminExercise = { id: string; order: number; type: ExerciseTypeName; prompt: string; data: unknown };

export type AdminLesson = {
  id: string;
  unitId: string;
  order: number;
  title: string;
  xpReward: number;
  learn: unknown;
  exercises: AdminExercise[];
};

/**
 * A lesson in the format of content/de/lessons/*.json, so an exported lesson
 * can be saved over its file and committed. Exercises in lesson order; the
 * order itself isn't stored in the file (it's the position in the list).
 */
export function lessonToContent(lesson: AdminLesson): LessonContent {
  return {
    id: lesson.id,
    unitId: lesson.unitId,
    order: lesson.order,
    title: lesson.title,
    xpReward: lesson.xpReward,
    learn: lesson.learn as LessonContent["learn"],
    exercises: [...lesson.exercises]
      .sort((a, b) => a.order - b.order)
      .map((e) => ({ id: e.id, type: e.type, prompt: e.prompt, data: e.data }) as LessonContent["exercises"][number]),
  };
}
