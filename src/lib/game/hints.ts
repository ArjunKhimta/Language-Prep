import { exerciseDataSchemas } from "@/lib/content/schema";
import type { StoredExercise } from "@/lib/exercises";

// Hints for fill in the blank and word bank (DECISIONS.md §7, §8). Worked out
// on the server from the stored answer, so answers never reach the browser.
// Using any hint in a lesson cancels its perfect bonus.

export const HINT_TYPES = new Set<StoredExercise["type"]>(["FILL_BLANK", "WORD_BANK"]);

/** The hint for an exercise, or null for types that don't have one. */
export function hintFor(exercise: StoredExercise): string | null {
  switch (exercise.type) {
    case "FILL_BLANK": {
      const { answer } = exerciseDataSchemas.FILL_BLANK.parse(exercise.data);
      return `Starts with “${[...answer][0]}”`;
    }
    case "WORD_BANK": {
      const { answer } = exerciseDataSchemas.WORD_BANK.parse(exercise.data);
      return `First word: “${answer[0]}”`;
    }
    default:
      return null;
  }
}
