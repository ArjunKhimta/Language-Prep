import { db } from "@/lib/db";
import { toDbDate } from "@/lib/game/time";
import type { ExplainStore } from "./explain";

// The database side of "Explain my mistake": the review queue check, the
// AiExplanation cache and the daily count in DailyActivity.aiExplanations.

export const dbExplainStore: ExplainStore = {
  async findQueuedExercise(userId, exerciseId) {
    const item = await db.reviewItem.findUnique({
      where: { userId_exerciseId: { userId, exerciseId } },
      select: { exercise: { select: { id: true, order: true, type: true, prompt: true, data: true } } },
    });
    return item?.exercise ?? null;
  },

  async findCached(exerciseId, normalisedWrongAnswer) {
    const row = await db.aiExplanation.findUnique({
      where: { exerciseId_normalisedWrongAnswer: { exerciseId, normalisedWrongAnswer } },
      select: { explanation: true },
    });
    return row?.explanation ?? null;
  },

  async reserve(userId, date) {
    // One statement, so the increment is atomic.
    const row = await db.dailyActivity.upsert({
      where: { userId_date: { userId, date: toDbDate(date) } },
      create: { userId, date: toDbDate(date), aiExplanations: 1 },
      update: { aiExplanations: { increment: 1 } },
      select: { aiExplanations: true },
    });
    return row.aiExplanations;
  },

  async release(userId, date) {
    await db.dailyActivity.updateMany({
      where: { userId, date: toDbDate(date), aiExplanations: { gt: 0 } },
      data: { aiExplanations: { decrement: 1 } },
    });
  },

  async save(exerciseId, normalisedWrongAnswer, explanation) {
    await db.aiExplanation.upsert({
      where: { exerciseId_normalisedWrongAnswer: { exerciseId, normalisedWrongAnswer } },
      create: { exerciseId, normalisedWrongAnswer, explanation },
      update: {},
    });
  },
};
