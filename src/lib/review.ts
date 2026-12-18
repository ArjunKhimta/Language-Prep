import { db } from "@/lib/db";
import { AnswerShapeError, answerToText, checkAnswer } from "@/lib/answers";
import type { ReviewAnswerResponse, ReviewItemForClient } from "@/lib/api-types";
import { TX_OPTIONS, fail, lockUser, type Outcome } from "@/lib/attempts";
import { toClientExercise } from "@/lib/exercises";
import { dailyGoal } from "@/lib/game/daily-goal";
import { gainHeart, refillHearts } from "@/lib/game/hearts";
import { afterReviewAnswer, isDue } from "@/lib/game/review";
import { localDate, toDbDate } from "@/lib/game/time";
import { XP_PER_CORRECT_REVIEW } from "@/lib/game/xp";
import type { ReviewAnswerInput } from "@/lib/validation";

// Review practice (DECISIONS.md §8, §9). It never costs hearts; each correct
// answer earns 1 XP (towards the daily goal, not the streak) and gives back
// 1 heart, and moves the item between Leitner boxes.

/** At most this many items in one practice session, oldest due first. */
export const REVIEW_SESSION_SIZE = 15;

const EXERCISE_SELECT = { id: true, order: true, type: true, prompt: true, data: true } as const;

export async function getDueReview(userId: string, now: Date = new Date()) {
  const where = { userId, dueAt: { lte: now } };
  const [items, dueCount] = await Promise.all([
    db.reviewItem.findMany({
      where,
      orderBy: [{ dueAt: "asc" }, { id: "asc" }],
      take: REVIEW_SESSION_SIZE,
      select: { id: true, box: true, timesWrong: true, exercise: { select: EXERCISE_SELECT } },
    }),
    db.reviewItem.count({ where }),
  ]);
  const forClient: ReviewItemForClient[] = items.map((item) => ({
    reviewItemId: item.id,
    box: item.box,
    timesWrong: item.timesWrong,
    exercise: toClientExercise(item.exercise),
  }));
  return { items: forClient, dueCount };
}

/** How many items are due now, how many are queued in all, and when the next one is due. */
export async function getReviewSummary(userId: string, now: Date = new Date()) {
  const [dueCount, totalCount, next] = await Promise.all([
    db.reviewItem.count({ where: { userId, dueAt: { lte: now } } }),
    db.reviewItem.count({ where: { userId } }),
    db.reviewItem.findFirst({
      where: { userId, dueAt: { gt: now } },
      orderBy: { dueAt: "asc" },
      select: { dueAt: true },
    }),
  ]);
  return { dueCount, totalCount, nextDueAt: next?.dueAt.toISOString() ?? null };
}

export async function submitReviewAnswer(
  userId: string,
  reviewItemId: string,
  input: ReviewAnswerInput,
  now: Date = new Date(),
): Promise<Outcome<ReviewAnswerResponse>> {
  return db.$transaction(async (tx) => {
    const hearts = await lockUser(tx, userId);

    // Someone else's item gets the same answer as a made-up id.
    const item = await tx.reviewItem.findFirst({
      where: { id: reviewItemId, userId },
      select: { id: true, box: true, dueAt: true, exercise: { select: EXERCISE_SELECT } },
    });
    if (!item) return fail(404, { error: "Review item not found" });

    // Already answered (a double tap, or a retry after the first one got
    // through): it has moved on to a later due date. Nothing is earned twice.
    if (!isDue(item, now)) {
      return fail(409, { error: "This one is already practised. On to the next!", code: "NOT_DUE" });
    }

    let checked;
    try {
      checked = checkAnswer(item.exercise, input.answer);
    } catch (error) {
      if (error instanceof AnswerShapeError) return fail(400, { error: error.message });
      throw error;
    }

    const move = afterReviewAnswer(item, checked.correct, now);
    if (move.action === "remove") {
      await tx.reviewItem.delete({ where: { id: item.id } });
    } else if (checked.correct) {
      await tx.reviewItem.update({ where: { id: item.id }, data: { box: move.box, dueAt: move.dueAt } });
    } else {
      await tx.reviewItem.update({
        where: { id: item.id },
        data: {
          box: move.box,
          dueAt: move.dueAt,
          timesWrong: { increment: 1 },
          lastWrongAnswer: answerToText(input.answer).slice(0, 200),
        },
      });
    }

    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { timeZone: true, dailyXpGoal: true },
    });
    const today = localDate(now, user.timeZone);
    const goalTarget = user.dailyXpGoal ?? 20;

    if (!checked.correct) {
      // No hearts lost and no XP. Report today's goal as it stands.
      const activity = await tx.dailyActivity.findUnique({
        where: { userId_date: { userId, date: toDbDate(today) } },
        select: { xpEarned: true },
      });
      // Any refill that has come due is saved while the row is locked.
      const refilled = refillHearts(hearts, now);
      if (refilled.changed) {
        await tx.user.update({
          where: { id: userId },
          data: { hearts: refilled.hearts, heartsUpdatedAt: refilled.heartsUpdatedAt },
        });
      }
      return {
        ok: true,
        body: {
          ...result(checked, move),
          xpEarned: 0,
          hearts: refilled.hearts,
          heartGained: false,
          nextHeartAt: refilled.nextHeartAt?.toISOString() ?? null,
          dailyGoal: dailyGoal(activity?.xpEarned ?? 0, goalTarget),
        },
      };
    }

    // Correct: 1 XP (total and today's), and 1 heart back.
    const gained = gainHeart(hearts, now);
    await tx.user.update({
      where: { id: userId },
      data: {
        totalXp: { increment: XP_PER_CORRECT_REVIEW },
        hearts: gained.hearts,
        heartsUpdatedAt: gained.heartsUpdatedAt,
      },
    });
    const activity = await tx.dailyActivity.upsert({
      where: { userId_date: { userId, date: toDbDate(today) } },
      create: { userId, date: toDbDate(today), xpEarned: XP_PER_CORRECT_REVIEW, lessonsCompleted: 0 },
      update: { xpEarned: { increment: XP_PER_CORRECT_REVIEW } },
      select: { xpEarned: true },
    });

    return {
      ok: true,
      body: {
        ...result(checked, move),
        xpEarned: XP_PER_CORRECT_REVIEW,
        hearts: gained.hearts,
        heartGained: gained.gained,
        nextHeartAt: gained.nextHeartAt?.toISOString() ?? null,
        dailyGoal: dailyGoal(activity.xpEarned, goalTarget, activity.xpEarned - XP_PER_CORRECT_REVIEW),
      },
    };
  }, TX_OPTIONS);
}

function result(checked: ReturnType<typeof checkAnswer>, move: ReturnType<typeof afterReviewAnswer>) {
  return {
    correct: checked.correct,
    correctAnswer: checked.correctAnswer,
    note: checked.note,
    removed: move.action === "remove",
    box: move.action === "move" ? move.box : null,
    nextDueAt: move.action === "move" ? move.dueAt.toISOString() : null,
  };
}
