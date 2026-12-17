import { z } from "zod";

// Shapes of the JSON content files (DECISIONS.md §4 and §10). The seed refuses
// to load content that fails these checks, and tests/content.test.ts runs them too.

const text = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9-]+$/, "ids use lower-case letters, digits and dashes");

// German nouns are capitalised, so every listed noun must start with a capital.
const nouns = z.array(z.string().regex(/^\p{Lu}/u, "nouns start with a capital letter")).default([]);

export const multipleChoiceData = z.object({
  options: z.array(text).length(4),
  answer: text,
});

export const wordBankData = z.object({
  words: z.array(text).min(2),
  answer: z.array(text).min(1),
});

export const fillBlankData = z.object({
  sentence: text,
  answer: text,
  alternatives: z.array(text).default([]),
  nouns,
});

export const listeningData = z.object({
  text,
  nouns,
});

export const exerciseDataSchemas = {
  MULTIPLE_CHOICE: multipleChoiceData,
  WORD_BANK: wordBankData,
  FILL_BLANK: fillBlankData,
  LISTENING: listeningData,
} as const;

export type ExerciseTypeName = keyof typeof exerciseDataSchemas;
export type ExerciseData<T extends ExerciseTypeName> = z.infer<(typeof exerciseDataSchemas)[T]>;

/** Words in a sentence, ignoring punctuation. */
function words(sentence: string): string[] {
  return sentence.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean);
}

function nounsAppearIn(nounList: string[], sentence: string, ctx: z.RefinementCtx) {
  const present = new Set(words(sentence));
  for (const noun of nounList) {
    if (!present.has(noun)) {
      ctx.addIssue({ code: "custom", path: ["data", "nouns"], message: `noun "${noun}" isn't in "${sentence}"` });
    }
  }
}

const base = { id, prompt: text };

export const exerciseSchema = z
  .discriminatedUnion("type", [
    z.object({ ...base, type: z.literal("MULTIPLE_CHOICE"), data: multipleChoiceData }),
    z.object({ ...base, type: z.literal("WORD_BANK"), data: wordBankData }),
    z.object({ ...base, type: z.literal("FILL_BLANK"), data: fillBlankData }),
    z.object({ ...base, type: z.literal("LISTENING"), data: listeningData }),
  ])
  .superRefine((exercise, ctx) => {
    switch (exercise.type) {
      case "MULTIPLE_CHOICE": {
        const { options, answer } = exercise.data;
        if (!options.includes(answer)) {
          ctx.addIssue({ code: "custom", path: ["data", "answer"], message: "answer must be one of the options" });
        }
        if (new Set(options).size !== options.length) {
          ctx.addIssue({ code: "custom", path: ["data", "options"], message: "options must be different" });
        }
        break;
      }
      case "WORD_BANK": {
        // Every answer word must be available in the bank, as many times as it's used.
        const bank = [...exercise.data.words];
        for (const word of exercise.data.answer) {
          const index = bank.indexOf(word);
          if (index === -1) {
            ctx.addIssue({ code: "custom", path: ["data", "answer"], message: `"${word}" isn't in the word bank` });
          } else {
            bank.splice(index, 1);
          }
        }
        if (bank.length === 0) {
          ctx.addIssue({ code: "custom", path: ["data", "words"], message: "the word bank needs at least one distractor" });
        }
        break;
      }
      case "FILL_BLANK": {
        const gaps = exercise.data.sentence.split("___").length - 1;
        if (gaps !== 1) {
          ctx.addIssue({ code: "custom", path: ["data", "sentence"], message: "the sentence needs exactly one ___" });
        }
        nounsAppearIn(exercise.data.nouns, exercise.data.answer, ctx);
        break;
      }
      case "LISTENING":
        nounsAppearIn(exercise.data.nouns, exercise.data.text, ctx);
        break;
    }
  });

export const lessonFileSchema = z.object({
  id,
  unitId: id,
  order: z.number().int().positive(),
  title: text,
  xpReward: z.number().int().positive(),
  exercises: z.array(exerciseSchema).min(1),
});

export const unitsFileSchema = z.array(
  z.object({ id, order: z.number().int().positive(), title: text }),
);

export const coursesFileSchema = z.array(
  z.object({ id, languageCode: z.string().regex(/^[a-z]{2}$/), name: text, isAvailable: z.boolean() }),
);

export type ExerciseContent = z.infer<typeof exerciseSchema>;
export type LessonContent = z.infer<typeof lessonFileSchema>;
export type UnitContent = z.infer<typeof unitsFileSchema>[number];
export type CourseContent = z.infer<typeof coursesFileSchema>[number];
