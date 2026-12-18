import { AnswerShapeError, answerToText, checkAnswer, type GivenAnswer } from "@/lib/answers";
import type { ApiErrorBody, ExplainResponse } from "@/lib/api-types";
import type { Outcome } from "@/lib/attempts";
import type { StoredExercise } from "@/lib/exercises";
import { normalise } from "@/lib/game/matching";
import { localDate, type LocalDate } from "@/lib/game/time";
import { AiUnavailableError, type AiPrompt } from "./gemini";
import { buildExplainPrompt, cleanExplanation } from "./prompt";

// "Explain my mistake" (DECISIONS.md §11). The database and Gemini are passed
// in, so the rules here are unit-tested without either.

/** New (not cached) explanations each user can ask for per local day. */
export const AI_DAILY_LIMIT = 20;

export const AI_UNAVAILABLE_MESSAGE = "Couldn't get an explanation right now.";
export const AI_LIMIT_MESSAGE = `You've used today's ${AI_DAILY_LIMIT} explanations. More tomorrow!`;

export type ExplainStore = {
  /** The exercise, if it's in this user's review queue (every wrong answer puts it there). */
  findQueuedExercise(userId: string, exerciseId: string): Promise<StoredExercise | null>;
  findCached(exerciseId: string, wrongAnswerKey: string): Promise<string | null>;
  /** Adds 1 to the user's count for that day and returns the new count. Must be atomic. */
  reserve(userId: string, date: LocalDate): Promise<number>;
  /** Takes 1 off again, after a refused or failed call. */
  release(userId: string, date: LocalDate): Promise<void>;
  /** Saves an explanation. Saving the same key twice keeps one row. */
  save(exerciseId: string, wrongAnswerKey: string, explanation: string): Promise<void>;
};

export type ExplainDeps = {
  store: ExplainStore;
  generate: (prompt: AiPrompt) => Promise<string>;
  now?: Date;
  /** Where failures are reported. Never given the key or the learner's answer. */
  log?: (message: string) => void;
};

export type ExplainInput = { exerciseId: string; answer: GivenAnswer };

/**
 * The cache key for a wrong answer: punctuation and extra spaces don't matter,
 * capitals do (they can be the mistake in German).
 */
export function wrongAnswerKey(answer: GivenAnswer): string {
  return normalise(answerToText(answer)).slice(0, 200);
}

const fail = (status: number, body: ApiErrorBody): Outcome<never> => ({ ok: false, status, body });

export async function explainMistake(
  user: { id: string; timeZone: string | null },
  input: ExplainInput,
  deps: ExplainDeps,
): Promise<Outcome<ExplainResponse>> {
  const { store, generate, now = new Date(), log = console.warn } = deps;

  const exercise = await store.findQueuedExercise(user.id, input.exerciseId);
  if (!exercise) {
    return fail(404, { error: "Explanations are only for exercises you've answered wrongly.", code: "NOT_IN_REVIEW" });
  }

  let correct: boolean;
  try {
    correct = checkAnswer(exercise, input.answer).correct;
  } catch (error) {
    if (error instanceof AnswerShapeError) return fail(400, { error: error.message });
    throw error;
  }
  if (correct) return fail(400, { error: "That answer is right, so there's no mistake to explain.", code: "NOT_WRONG" });

  const key = wrongAnswerKey(input.answer);
  const cached = await store.findCached(exercise.id, key);
  if (cached !== null) return { ok: true, body: { explanation: cached, cached: true } };

  // Take a slot before calling Gemini, so two quick taps can't both get past the limit.
  const today = localDate(now, user.timeZone);
  const used = await store.reserve(user.id, today);
  if (used > AI_DAILY_LIMIT) {
    await store.release(user.id, today);
    return fail(429, { error: AI_LIMIT_MESSAGE, code: "AI_LIMIT" });
  }

  let explanation: string;
  try {
    explanation = cleanExplanation(await generate(buildExplainPrompt(exercise, answerToText(input.answer))));
    if (!explanation) throw new AiUnavailableError("empty reply");
  } catch (error) {
    await store.release(user.id, today);
    log(`Explain my mistake failed: ${error instanceof AiUnavailableError ? error.reason : "unexpected error"}`);
    return fail(503, { error: AI_UNAVAILABLE_MESSAGE, code: "AI_UNAVAILABLE" });
  }

  await store.save(exercise.id, key, explanation);
  return { ok: true, body: { explanation, cached: false } };
}
