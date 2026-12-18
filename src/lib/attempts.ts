import { db } from "@/lib/db";
import { AnswerShapeError, answerToText, checkAnswer } from "@/lib/answers";
import type { AnswerResponse, ApiErrorBody, AttemptStatus, CompleteResponse } from "@/lib/api-types";
import { dailyGoal } from "@/lib/game/daily-goal";
import { loseHeart, refillHearts } from "@/lib/game/hearts";
import { afterLessonCompleted } from "@/lib/game/streak";
import { fromDbDate, localDate, toDbDate } from "@/lib/game/time";
import { accuracy, lessonXp } from "@/lib/game/xp";
import { getNextLessonId } from "@/lib/path";
import type { AnswerInput } from "@/lib/validation";
import type { Prisma } from "@/generated/prisma/client";

// Answering and completing a lesson attempt (DECISIONS.md §5, §8, §9).
// Each runs in one transaction that first locks the user's row, so two quick
// requests can't both spend the same heart or both complete the lesson.

export type Outcome<T> = { ok: true; body: T } | { ok: false; status: number; body: ApiErrorBody };

export const fail = (status: number, body: ApiErrorBody): Outcome<never> => ({ ok: false, status, body });

// Neon may be far from a developer's machine; on Vercel it's close by.
export const TX_OPTIONS = { maxWait: 10_000, timeout: 20_000 };

/** Locks the user row for the rest of the transaction, so requests for one user run one at a time. */
export async function lockUser(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
  return tx.user.findUniqueOrThrow({ where: { id: userId }, select: { hearts: true, heartsUpdatedAt: true } });
}

export async function submitAnswer(
  userId: string,
  attemptId: string,
  input: AnswerInput,
  now: Date = new Date(),
): Promise<Outcome<AnswerResponse>> {
  return db.$transaction(async (tx) => {
    const user = await lockUser(tx, userId);

    // Someone else's attempt id gets the same answer as a made-up one.
    const attempt = await tx.lessonAttempt.findFirst({
      where: { id: attemptId, userId },
      select: { id: true, lessonId: true, status: true, totalCount: true },
    });
    if (!attempt) return fail(404, { error: "Lesson attempt not found" });

    const exercise = await tx.exercise.findFirst({
      where: { id: input.exerciseId, lessonId: attempt.lessonId },
      select: { id: true, order: true, type: true, prompt: true, data: true },
    });
    if (!exercise) return fail(400, { error: "This exercise isn't part of the lesson" });

    const answeredCount = () => tx.attemptAnswer.count({ where: { attemptId } });

    // Already answered (e.g. a retry after a lost response): the first result, nothing changed.
    const existing = await tx.attemptAnswer.findUnique({
      where: { attemptId_exerciseId: { attemptId, exerciseId: exercise.id } },
    });
    if (existing) {
      const first = checkAnswer(exercise, existing.answer as string | string[]);
      const hearts = refillHearts(user, now);
      return {
        ok: true,
        body: {
          correct: existing.correct,
          correctAnswer: first.correctAnswer,
          note: existing.correct ? first.note : null,
          hearts: hearts.hearts,
          nextHeartAt: hearts.nextHeartAt?.toISOString() ?? null,
          status: attempt.status,
          answeredCount: await answeredCount(),
          totalCount: attempt.totalCount,
          repeated: true,
          skipped: existing.skipped,
        },
      };
    }

    if (attempt.status !== "IN_PROGRESS") {
      return fail(409, { error: "This lesson has already ended", code: "ATTEMPT_FINISHED", status: attempt.status });
    }

    // "Can't speak now" (DECISIONS.md §8): speaking exercises only.
    const skip = "skip" in input;
    if (skip && exercise.type !== "SPEAKING") {
      return fail(400, { error: "Only speaking exercises can be skipped", code: "NOT_SKIPPABLE" });
    }

    let checked;
    try {
      checked = checkAnswer(exercise, skip ? "" : input.answer);
    } catch (error) {
      if (error instanceof AnswerShapeError) return fail(400, { error: error.message });
      throw error;
    }

    // Out of hearts already (possible with a second lesson open in another tab): the lesson ends as failed.
    const refilled = refillHearts(user, now);
    if (refilled.hearts <= 0) {
      await tx.lessonAttempt.update({ where: { id: attempt.id }, data: { status: "FAILED", finishedAt: now } });
      return fail(409, {
        error: "You're out of hearts, so this lesson has ended.",
        code: "NO_HEARTS",
        nextHeartAt: refilled.nextHeartAt?.toISOString() ?? null,
        status: "FAILED",
      });
    }

    if (skip) {
      // Neither right nor wrong: no heart lost, no XP, not added to review.
      await tx.attemptAnswer.create({
        data: { attemptId, exerciseId: exercise.id, answer: "", correct: false, skipped: true, answeredAt: now },
      });
      if (refilled.changed) {
        await tx.user.update({ where: { id: userId }, data: { hearts: refilled.hearts, heartsUpdatedAt: refilled.heartsUpdatedAt } });
      }
      return {
        ok: true,
        body: {
          correct: false,
          correctAnswer: checked.correctAnswer,
          note: null,
          hearts: refilled.hearts,
          nextHeartAt: refilled.nextHeartAt?.toISOString() ?? null,
          status: attempt.status,
          answeredCount: await answeredCount(),
          totalCount: attempt.totalCount,
          repeated: false,
          skipped: true,
        },
      };
    }

    await tx.attemptAnswer.create({
      data: { attemptId, exerciseId: exercise.id, answer: input.answer, correct: checked.correct, answeredAt: now },
    });

    let hearts = refilled;
    let status: AttemptStatus = attempt.status;
    if (checked.correct) {
      await tx.lessonAttempt.update({ where: { id: attempt.id }, data: { correctCount: { increment: 1 } } });
      if (refilled.changed) {
        await tx.user.update({
          where: { id: userId },
          data: { hearts: refilled.hearts, heartsUpdatedAt: refilled.heartsUpdatedAt },
        });
      }
    } else {
      const lost = loseHeart(user, now);
      hearts = { ...lost, changed: true };
      await tx.user.update({ where: { id: userId }, data: { hearts: lost.hearts, heartsUpdatedAt: lost.heartsUpdatedAt } });

      // Into the review queue at box 1, due now (DECISIONS.md §9).
      const lastWrongAnswer = answerToText(input.answer).slice(0, 200);
      await tx.reviewItem.upsert({
        where: { userId_exerciseId: { userId, exerciseId: exercise.id } },
        create: { userId, exerciseId: exercise.id, box: 1, dueAt: now, timesWrong: 1, lastWrongAnswer },
        update: { box: 1, dueAt: now, timesWrong: { increment: 1 }, lastWrongAnswer },
      });

      if (lost.hearts <= 0) {
        status = "FAILED";
        await tx.lessonAttempt.update({ where: { id: attempt.id }, data: { status: "FAILED", finishedAt: now } });
      }
    }

    return {
      ok: true,
      body: {
        correct: checked.correct,
        correctAnswer: checked.correctAnswer,
        note: checked.note,
        hearts: hearts.hearts,
        nextHeartAt: hearts.nextHeartAt?.toISOString() ?? null,
        status,
        answeredCount: await answeredCount(),
        totalCount: attempt.totalCount,
        repeated: false,
        skipped: false,
      },
    };
  }, TX_OPTIONS);
}

export async function completeAttempt(
  userId: string,
  attemptId: string,
  now: Date = new Date(),
): Promise<Outcome<CompleteResponse>> {
  const outcome = await db.$transaction(async (tx): Promise<Outcome<Omit<CompleteResponse, "nextLessonId"> & { lessonId: string }>> => {
    await lockUser(tx, userId);

    const attempt = await tx.lessonAttempt.findFirst({
      where: { id: attemptId, userId },
      select: {
        id: true,
        lessonId: true,
        status: true,
        totalCount: true,
        correctCount: true,
        hintedExerciseIds: true,
        lesson: { select: { xpReward: true } },
      },
    });
    if (!attempt) return fail(404, { error: "Lesson attempt not found" });
    if (attempt.status === "COMPLETED") {
      return fail(409, { error: "This lesson is already completed", code: "ALREADY_COMPLETED", status: attempt.status });
    }
    if (attempt.status === "FAILED") {
      return fail(409, { error: "This lesson ended when you ran out of hearts", code: "ATTEMPT_FAILED", status: attempt.status });
    }

    const answered = await tx.attemptAnswer.count({ where: { attemptId } });
    if (answered < attempt.totalCount) {
      return fail(409, { error: "Answer every exercise first", code: "NOT_FINISHED" });
    }

    const hintsUsed = new Set(attempt.hintedExerciseIds).size;
    const skippedCount = await tx.attemptAnswer.count({ where: { attemptId, skipped: true } });
    const xp = lessonXp({
      correctCount: attempt.correctCount,
      totalCount: attempt.totalCount,
      xpReward: attempt.lesson.xpReward,
      hintsUsed,
      skippedCount,
    });
    const lessonAccuracy = accuracy(attempt.correctCount, attempt.totalCount - skippedCount);

    await tx.lessonAttempt.update({
      where: { id: attempt.id },
      data: { status: "COMPLETED", finishedAt: now, xpEarned: xp.total },
    });

    // Streak and daily goal, in the user's own time zone (§8). "Today" is the
    // day the lesson is completed, even if it was started before midnight.
    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timeZone: true, dailyXpGoal: true, currentStreak: true, longestStreak: true, lastActiveDate: true },
    });
    const today = localDate(now, user.timeZone);
    const streak = afterLessonCompleted(
      {
        currentStreak: user.currentStreak,
        longestStreak: user.longestStreak,
        lastActiveDate: user.lastActiveDate ? fromDbDate(user.lastActiveDate) : null,
      },
      today,
    );
    await tx.user.update({
      where: { id: userId },
      data: {
        totalXp: { increment: xp.total },
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastActiveDate: streak.lastActiveDate ? toDbDate(streak.lastActiveDate) : null,
      },
    });
    const activity = await tx.dailyActivity.upsert({
      where: { userId_date: { userId, date: toDbDate(today) } },
      create: { userId, date: toDbDate(today), xpEarned: xp.total, lessonsCompleted: 1 },
      update: { xpEarned: { increment: xp.total }, lessonsCompleted: { increment: 1 } },
      select: { xpEarned: true },
    });
    const goal = dailyGoal(activity.xpEarned, user.dailyXpGoal ?? 20, activity.xpEarned - xp.total);

    const progress = await tx.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId: attempt.lessonId } },
      select: { bestAccuracy: true },
    });
    await tx.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: attempt.lessonId } },
      create: { userId, lessonId: attempt.lessonId, completedAt: now, bestAccuracy: lessonAccuracy, timesCompleted: 1 },
      update: {
        completedAt: now,
        bestAccuracy: Math.max(progress?.bestAccuracy ?? 0, lessonAccuracy),
        timesCompleted: { increment: 1 },
      },
    });

    return {
      ok: true,
      body: {
        lessonId: attempt.lessonId,
        xpEarned: xp.total,
        xp: { correct: xp.correct, completion: xp.completion, perfectBonus: xp.perfectBonus, hintsUsed },
        accuracy: lessonAccuracy,
        correctCount: attempt.correctCount,
        totalCount: attempt.totalCount,
        skippedCount,
        streak: { current: streak.currentStreak, longest: streak.longestStreak, extendedToday: streak.extendedToday },
        dailyGoal: goal,
      },
    };
  }, TX_OPTIONS);

  if (!outcome.ok) return outcome;
  const { lessonId, ...body } = outcome.body;
  return { ok: true, body: { ...body, nextLessonId: await getNextLessonId(lessonId) } };
}
