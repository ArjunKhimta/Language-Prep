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

/** Speaking: the German sentence to say aloud, and its English meaning shown under it. */
export const speakingData = z.object({
  text,
  translation: text,
});

export const exerciseDataSchemas = {
  MULTIPLE_CHOICE: multipleChoiceData,
  WORD_BANK: wordBankData,
  FILL_BLANK: fillBlankData,
  LISTENING: listeningData,
  SPEAKING: speakingData,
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
    z.object({ ...base, type: z.literal("SPEAKING"), data: speakingData }),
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
      case "SPEAKING":
        break;
    }
  });

// ---------- The Learn step (DECISIONS.md §4, §10) ----------

export const ARTICLES = ["der", "die", "das"] as const;

export const learnCardSchema = z
  .object({
    /** German word or phrase. A noun is written without its article, which goes in `article`. */
    de: text,
    en: text,
    article: z.enum(ARTICLES).optional(),
    plural: text.optional(),
  })
  .superRefine((card, ctx) => {
    if (card.article && !/^\p{Lu}[\p{L}-]*$/u.test(card.de)) {
      ctx.addIssue({ code: "custom", path: ["article"], message: `an article goes with one capitalised noun, not "${card.de}"` });
    }
    if (card.plural && !card.article) {
      ctx.addIssue({ code: "custom", path: ["plural"], message: "only nouns (cards with an article) have a plural" });
    }
  });

export const learnSchema = z.object({
  cards: z.array(learnCardSchema).min(3, "3 to 5 cards").max(5, "3 to 5 cards"),
  tip: z.object({
    title: text.max(40),
    body: text.max(200, "keep the tip short (200 characters at most)"),
    example: z.object({ de: text, en: text }).optional(),
  }),
});

export type LearnCard = z.infer<typeof learnCardSchema>;
export type LearnContent = z.infer<typeof learnSchema>;

/** Every piece of text in an exercise, options and distractors included. */
function exerciseTexts(exercise: z.infer<typeof exerciseSchema>): string[] {
  switch (exercise.type) {
    case "MULTIPLE_CHOICE":
      return [exercise.prompt, ...exercise.data.options];
    case "WORD_BANK":
      return [exercise.prompt, ...exercise.data.words];
    case "FILL_BLANK":
      return [exercise.prompt, exercise.data.sentence.replace("___", exercise.data.answer), ...exercise.data.alternatives];
    case "LISTENING":
    case "SPEAKING":
      return [exercise.prompt, exercise.data.text];
  }
}

/** The right answers only, written out in full. Wrong options like "der Brot" are left out. */
function correctTexts(exercise: z.infer<typeof exerciseSchema>): string[] {
  switch (exercise.type) {
    case "MULTIPLE_CHOICE":
      return [exercise.data.answer];
    case "WORD_BANK":
      return [exercise.data.answer.join(" ")];
    case "FILL_BLANK":
      return [exercise.data.sentence.replace("___", exercise.data.answer)];
    case "LISTENING":
    case "SPEAKING":
      return [exercise.data.text];
  }
}

/**
 * Cards may only use words from the lesson's own exercises, a noun listed in
 * an exercise needs its article on the card, and the article must match the
 * one the exercises use with that noun.
 */
function checkLearnCards(lesson: { exercises: z.infer<typeof exerciseSchema>[]; learn: LearnContent }, ctx: z.RefinementCtx) {
  const known = new Set(lesson.exercises.flatMap(exerciseTexts).flatMap(words).map((w) => w.toLowerCase()));
  const nouns = new Set(
    lesson.exercises.flatMap((e) => (e.type === "FILL_BLANK" || e.type === "LISTENING" ? e.data.nouns : [])),
  );
  const correct = lesson.exercises.flatMap(correctTexts).join(" \n ");

  for (const [index, card] of lesson.learn.cards.entries()) {
    const path = ["learn", "cards", index];
    for (const word of [...words(card.de), ...(card.plural ? [card.plural] : [])]) {
      if (!known.has(word.toLowerCase())) {
        ctx.addIssue({ code: "custom", path, message: `"${word}" doesn't appear in this lesson's exercises` });
      }
    }
    if (!card.article && nouns.has(card.de)) {
      ctx.addIssue({ code: "custom", path, message: `"${card.de}" is a noun in this lesson, so its card needs der, die or das` });
    }
    if (card.article) {
      const used = [...correct.matchAll(new RegExp(`(?<!\\p{L})(der|die|das) ${card.de}(?!\\p{L})`, "giu"))].map((m) => m[1].toLowerCase());
      const wrong = used.find((article) => article !== card.article);
      if (wrong) {
        ctx.addIssue({ code: "custom", path, message: `the exercises say "${wrong} ${card.de}", the card says "${card.article}"` });
      }
    }
  }
}

/** A speaking sentence may only use words the lesson's other exercises already use. */
function checkSpeakingWords(lesson: { exercises: z.infer<typeof exerciseSchema>[] }, ctx: z.RefinementCtx) {
  for (const [index, exercise] of lesson.exercises.entries()) {
    if (exercise.type !== "SPEAKING") continue;
    const others = lesson.exercises.filter((other) => other !== exercise && other.type !== "SPEAKING");
    const known = new Set(others.flatMap(exerciseTexts).flatMap(words).map((w) => w.toLowerCase()));
    for (const word of words(exercise.data.text)) {
      if (!known.has(word.toLowerCase())) {
        ctx.addIssue({
          code: "custom",
          path: ["exercises", index, "data", "text"],
          message: `"${word}" isn't used in this lesson's other exercises, so it hasn't been taught yet`,
        });
      }
    }
  }
}

export const lessonFileSchema = z
  .object({
    id,
    unitId: id,
    order: z.number().int().positive(),
    title: text,
    xpReward: z.number().int().positive(),
    learn: learnSchema,
    exercises: z.array(exerciseSchema).min(1),
  })
  .superRefine(checkLearnCards)
  .superRefine(checkSpeakingWords);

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
