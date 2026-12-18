// German feedback words shown in the lesson player, each with an English gloss
// for learners. UI text, not lesson content. Words are rotated in turn rather
// than picked at random, so the same answer always shows the same word.

export type FeedbackWord = { de: string; en: string };

export const CORRECT_WORDS: readonly FeedbackWord[] = [
  { de: "Super!", en: "Great!" },
  { de: "Richtig!", en: "Correct!" },
  { de: "Toll!", en: "Brilliant!" },
  { de: "Genau!", en: "Exactly!" },
  { de: "Sehr gut!", en: "Very good!" },
  { de: "Prima!", en: "Excellent!" },
];

/** A correct answer accepted with a small slip (the note explains it). */
export const SLIP_WORD: FeedbackWord = { de: "Fast perfekt!", en: "Almost perfect!" };

export const WRONG_WORDS: readonly FeedbackWord[] = [
  { de: "Leider nicht", en: "Sadly not" },
  { de: "Nicht ganz", en: "Not quite" },
];

export const PERFECT_LESSON_WORD: FeedbackWord = { de: "Perfekt!", en: "Perfect!" };
/** The login tagline: the first part is plain, the second gets the gold highlight. */
export const TAGLINE = { de: ["Lern Deutsch,", "Schritt für Schritt"], en: "Learn German, step by step." } as const;
export const LESSON_DONE_WORD: FeedbackWord = { de: "Gut gemacht!", en: "Well done!" };
export const OUT_OF_HEARTS_WORD: FeedbackWord = { de: "Keine Herzen mehr", en: "No hearts left" };

/** The word for the answer given as the `turn`-th of the lesson (any whole number). */
export function feedbackWord(result: { correct: boolean; note: string | null }, turn: number): FeedbackWord {
  if (result.correct && result.note) return SLIP_WORD;
  const words = result.correct ? CORRECT_WORDS : WRONG_WORDS;
  const index = ((Math.trunc(turn) % words.length) + words.length) % words.length;
  return words[index];
}
