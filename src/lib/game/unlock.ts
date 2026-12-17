// Lesson unlocking (DECISIONS.md §3): a lesson is unlocked when the lesson
// before it, in course order, has a progress row. Course order is unit order,
// then lesson order, so a unit's first lesson follows the last lesson of the
// unit before. Pure functions, no database.

export type LessonStatus = "locked" | "unlocked" | "completed";

export function lessonStatuses(
  orderedLessonIds: readonly string[],
  completedIds: ReadonlySet<string>,
): Map<string, LessonStatus> {
  const statuses = new Map<string, LessonStatus>();
  orderedLessonIds.forEach((id, index) => {
    if (completedIds.has(id)) {
      statuses.set(id, "completed");
    } else if (index === 0 || completedIds.has(orderedLessonIds[index - 1])) {
      statuses.set(id, "unlocked");
    } else {
      statuses.set(id, "locked");
    }
  });
  return statuses;
}

/** True when the lesson can be started: it's unlocked or already completed. Unknown lessons are never playable. */
export function isLessonPlayable(
  lessonId: string,
  orderedLessonIds: readonly string[],
  completedIds: ReadonlySet<string>,
): boolean {
  const status = lessonStatuses(orderedLessonIds, completedIds).get(lessonId);
  return status === "unlocked" || status === "completed";
}
