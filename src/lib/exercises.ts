import { exerciseDataSchemas, type ExerciseTypeName } from "@/lib/content/schema";

// The only way exercises leave the server. Answer fields are removed here
// (DECISIONS.md §3 and §7). Listening exercises keep their text, because the
// browser has to read it aloud, and speaking exercises keep theirs, because the
// learner has to read it out: the documented exceptions in §7.

export const EXERCISE_TYPES: readonly ExerciseTypeName[] = ["MULTIPLE_CHOICE", "WORD_BANK", "FILL_BLANK", "LISTENING", "SPEAKING"];

type Base = { id: string; order: number; prompt: string };

export type ClientExercise =
  | (Base & { type: "MULTIPLE_CHOICE"; data: { options: string[] } })
  | (Base & { type: "WORD_BANK"; data: { words: string[] } })
  | (Base & { type: "FILL_BLANK"; data: { sentence: string } })
  | (Base & { type: "LISTENING"; data: { text: string } })
  | (Base & { type: "SPEAKING"; data: { text: string; translation: string } });

export type StoredExercise = Base & { type: ExerciseTypeName; data: unknown };

/** Fisher–Yates shuffle into a new array. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function toClientExercise(exercise: StoredExercise, random: () => number = Math.random): ClientExercise {
  const base = { id: exercise.id, order: exercise.order, prompt: exercise.prompt };
  switch (exercise.type) {
    case "MULTIPLE_CHOICE": {
      // Shuffled, so the order written in the content file doesn't give the answer away.
      const { options } = exerciseDataSchemas.MULTIPLE_CHOICE.parse(exercise.data);
      return { ...base, type: "MULTIPLE_CHOICE", data: { options: shuffle(options, random) } };
    }
    case "WORD_BANK": {
      const { words } = exerciseDataSchemas.WORD_BANK.parse(exercise.data);
      return { ...base, type: "WORD_BANK", data: { words: shuffle(words, random) } };
    }
    case "FILL_BLANK": {
      const { sentence } = exerciseDataSchemas.FILL_BLANK.parse(exercise.data);
      return { ...base, type: "FILL_BLANK", data: { sentence } };
    }
    case "LISTENING": {
      const { text } = exerciseDataSchemas.LISTENING.parse(exercise.data);
      return { ...base, type: "LISTENING", data: { text } };
    }
    case "SPEAKING": {
      const { text, translation } = exerciseDataSchemas.SPEAKING.parse(exercise.data);
      return { ...base, type: "SPEAKING", data: { text, translation } };
    }
  }
}
