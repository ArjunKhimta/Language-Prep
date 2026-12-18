import type { LearnCard } from "@/lib/content/schema";
import { shuffle } from "@/lib/exercises";

// The Learn step before a lesson's exercises (DECISIONS.md §10): word cards, a
// tip, then a quick check matching 3 German words to their English. Pure
// functions, shared by the UI and the tests.

/** How a card's German is shown and read aloud: "der Kaffee", "Guten Morgen". */
export function cardGerman(card: Pick<LearnCard, "de" | "article">): string {
  return card.article ? `${card.article} ${card.de}` : card.de;
}

/** Text for the German voice: the "…" in "Ich heiße …" isn't read out. */
export function speechText(text: string): string {
  return text.replace(/…/g, "").trim();
}

export const MATCH_PAIRS = 3;

export type MatchPair = { id: number; de: string; en: string };

export type MatchState = {
  pairs: MatchPair[];
  /** The German column and the English column, each in its own shuffled order (pair ids). */
  left: number[];
  right: number[];
  matched: number[];
  selected: { left: number | null; right: number | null };
  /** The last wrong pair, shown red until the next tap. */
  wrong: { left: number; right: number } | null;
};

export type MatchAction = { type: "tap"; side: "left" | "right"; id: number };

/** Picks up to 3 cards and shuffles both columns. `random` is injectable for tests. */
export function startMatch(cards: readonly LearnCard[], random: () => number = Math.random): MatchState {
  const pairs = shuffle(
    cards.map((card, id) => ({ id, de: cardGerman(card), en: card.en })),
    random,
  ).slice(0, MATCH_PAIRS);
  const ids = pairs.map((pair) => pair.id);
  return {
    pairs,
    left: shuffle(ids, random),
    right: shuffle(ids, random),
    matched: [],
    selected: { left: null, right: null },
    wrong: null,
  };
}

/**
 * One tap. Tapping a word on each side checks the pair: a right pair is
 * locked in, a wrong one is marked and both sides are cleared. Tapping a
 * matched word does nothing; tapping the selected word again unselects it.
 */
export function matchReducer(state: MatchState, action: MatchAction): MatchState {
  const { side, id } = action;
  if (state.matched.includes(id) || !state.pairs.some((pair) => pair.id === id)) return state;

  const selected = { ...state.selected, [side]: state.selected[side] === id ? null : id };
  if (selected.left === null || selected.right === null) {
    return { ...state, selected, wrong: null };
  }
  if (selected.left === selected.right) {
    return { ...state, matched: [...state.matched, id], selected: { left: null, right: null }, wrong: null };
  }
  return { ...state, selected: { left: null, right: null }, wrong: { left: selected.left, right: selected.right } };
}

export function matchDone(state: MatchState): boolean {
  return state.pairs.length > 0 && state.matched.length === state.pairs.length;
}
