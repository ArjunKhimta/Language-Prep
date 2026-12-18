import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { applyEdit, type FieldError, type LessonEdit } from "./edit";
import type { AdminLesson } from "./export";

// Saves one admin edit (DECISIONS.md §13) in a transaction that locks the
// lesson row, so two admins saving at once can't overwrite each other's change
// unseen. Learners see the change at once. Changing an exercise clears its
// cached "Explain my mistake" answers, which were written for the old version.

export type SaveOutcome =
  | { ok: true; exerciseId: string | null }
  | { ok: false; status: 400 | 404; error: string; fieldErrors?: FieldError[] };

export async function saveLessonEdit(lessonId: string, edit: LessonEdit): Promise<SaveOutcome> {
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Lesson" WHERE "id" = ${lessonId} FOR UPDATE`;
      const row = await tx.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          unitId: true,
          order: true,
          title: true,
          xpReward: true,
          learn: true,
          exercises: { select: { id: true, order: true, type: true, prompt: true, data: true } },
        },
      });
      if (!row) return { ok: false, status: 404, error: "Lesson not found" } as const;
      const lesson: AdminLesson = row;

      const result = applyEdit(lesson, edit);
      if (!result.ok) {
        return { ok: false, status: 400, error: result.errors[0]?.message ?? "This change isn't valid", fieldErrors: result.errors } as const;
      }

      switch (edit.kind) {
        case "lesson":
          await tx.lesson.update({ where: { id: lessonId }, data: { title: result.lesson.title, xpReward: result.lesson.xpReward } });
          break;
        case "exercise": {
          const saved = result.lesson.exercises.find((e) => e.id === result.exerciseId)!;
          await tx.exercise.update({ where: { id: saved.id }, data: { prompt: saved.prompt, data: saved.data as Prisma.InputJsonValue } });
          await tx.aiExplanation.deleteMany({ where: { exerciseId: saved.id } });
          break;
        }
        case "add": {
          const added = result.lesson.exercises.find((e) => e.id === result.exerciseId)!;
          await tx.exercise.create({
            data: { id: added.id, lessonId, order: added.order, type: added.type, prompt: added.prompt, data: added.data as Prisma.InputJsonValue },
          });
          break;
        }
      }
      return { ok: true, exerciseId: result.exerciseId } as const;
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

/** The lesson an exercise belongs to, for routes that only have the exercise id. */
export async function lessonIdOf(exerciseId: string): Promise<string | null> {
  const exercise = await db.exercise.findUnique({ where: { id: exerciseId }, select: { lessonId: true } });
  return exercise?.lessonId ?? null;
}
