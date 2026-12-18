import { db } from "@/lib/db";
import type { HintResponse } from "@/lib/api-types";
import { fail, type Outcome } from "@/lib/attempts";
import { HINT_TYPES, hintFor } from "@/lib/game/hints";

// A hint for one exercise in a lesson attempt (DECISIONS.md §5, §8). The hint
// comes from the stored answer on the server. The exercise is recorded on the
// attempt, and any hint cancels the lesson's perfect bonus.

export async function requestHint(userId: string, attemptId: string, exerciseId: string): Promise<Outcome<HintResponse>> {
  // Someone else's attempt id gets the same answer as a made-up one.
  const attempt = await db.lessonAttempt.findFirst({
    where: { id: attemptId, userId },
    select: { id: true, lessonId: true, status: true, hintedExerciseIds: true },
  });
  if (!attempt) return fail(404, { error: "Lesson attempt not found" });
  if (attempt.status !== "IN_PROGRESS") {
    return fail(409, { error: "This lesson has already ended", code: "ATTEMPT_FINISHED", status: attempt.status });
  }

  const exercise = await db.exercise.findFirst({
    where: { id: exerciseId, lessonId: attempt.lessonId },
    select: { id: true, order: true, type: true, prompt: true, data: true },
  });
  if (!exercise) return fail(400, { error: "This exercise isn't part of the lesson" });
  if (!HINT_TYPES.has(exercise.type)) {
    return fail(400, { error: "Hints are only for fill in the blank and word bank", code: "NO_HINT" });
  }

  const answered = await db.attemptAnswer.findUnique({
    where: { attemptId_exerciseId: { attemptId, exerciseId } },
    select: { exerciseId: true },
  });
  if (answered) return fail(409, { error: "This one is already answered", code: "ALREADY_ANSWERED" });

  // Asking again for the same exercise returns the same hint and counts once.
  if (!attempt.hintedExerciseIds.includes(exercise.id)) {
    await db.lessonAttempt.update({
      where: { id: attempt.id },
      data: { hintedExerciseIds: { push: exercise.id } },
    });
  }
  return { ok: true, body: { exerciseId: exercise.id, hint: hintFor(exercise)! } };
}
