import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import type { StoredExercise } from "@/lib/exercises";
import { HINT_TYPES, hintFor } from "@/lib/game/hints";
import { MATCH_PAIRS, cardGerman, matchDone, matchReducer, speechText, startMatch, type MatchState } from "@/lib/learn";

const lessons = loadContent().bundles.flatMap((bundle) => bundle.lessons);
const exercises: StoredExercise[] = lessons.flatMap((lesson) =>
  lesson.exercises.map((exercise, index) => ({ ...exercise, order: index + 1 })),
);
const byId = (id: string) => exercises.find((e) => e.id === id)!;

/** A fixed "random" so shuffles are repeatable. */
function seeded(seed = 1) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x - 1) / 2147483646;
  };
}

describe("hints", () => {
  it("gives the first letter for fill in the blank", () => {
    expect(hintFor(byId("de-u1-l1-e7"))).toBe("Starts with “b”"); // Ich ___ Tom. → bin
    expect(hintFor(byId("de-u2-l2-e7"))).toBe("Starts with “B”"); // Brüder
  });

  it("gives the first word for the word bank", () => {
    expect(hintFor(byId("de-u1-l1-e3"))).toBe("First word: “Ich”");
    expect(hintFor(byId("de-u2-l2-e4"))).toBe("First word: “Meine”");
  });

  it("has a hint for every fill-in-the-blank and word-bank exercise, and none for the others", () => {
    for (const exercise of exercises) {
      const hint = hintFor(exercise);
      if (HINT_TYPES.has(exercise.type)) expect(hint, exercise.id).toMatch(/^(Starts with|First word:) “.+”$/);
      else expect(hint, exercise.id).toBeNull();
    }
  });

  it("never gives away more than the first word of a sentence", () => {
    for (const exercise of exercises.filter((e) => e.type === "WORD_BANK")) {
      const words = (exercise.data as { answer: string[] }).answer;
      expect(hintFor(exercise)).not.toContain(words.slice(0, 2).join(" "));
    }
  });
});

describe("Learn cards", () => {
  it("shows nouns with their article", () => {
    expect(cardGerman({ de: "Kaffee", article: "der" })).toBe("der Kaffee");
    expect(cardGerman({ de: "Guten Morgen" })).toBe("Guten Morgen");
  });

  it("doesn't read the … aloud", () => {
    expect(speechText("Ich heiße …")).toBe("Ich heiße");
  });
});

describe("the match check", () => {
  const cards = lessons.find((l) => l.id === "de-u2-l1")!.learn.cards;
  const fresh = () => startMatch(cards, seeded(7));
  const tap = (state: MatchState, side: "left" | "right", id: number) => matchReducer(state, { type: "tap", side, id });

  it("uses 3 of the lesson's cards, with articles, in two shuffled columns", () => {
    const state = fresh();
    expect(state.pairs).toHaveLength(MATCH_PAIRS);
    for (const pair of state.pairs) {
      expect(pair.de).toBe(cardGerman(cards[pair.id]));
      expect(pair.en).toBe(cards[pair.id].en);
    }
    expect([...state.left].sort()).toEqual(state.pairs.map((p) => p.id).sort());
    expect([...state.right].sort()).toEqual([...state.left].sort());
  });

  it("uses every card when a lesson has exactly 3", () => {
    expect(startMatch(cards.slice(0, 3), seeded(3)).pairs.map((p) => p.id).sort()).toEqual([0, 1, 2]);
  });

  it("locks in a right pair", () => {
    const [a] = fresh().pairs;
    const state = tap(tap(fresh(), "left", a.id), "right", a.id);
    expect(state.matched).toEqual([a.id]);
    expect(state.selected).toEqual({ left: null, right: null });
    expect(state.wrong).toBeNull();
  });

  it("marks a wrong pair and clears both sides, then clears the mark on the next tap", () => {
    const [a, b] = fresh().pairs;
    let state = tap(tap(fresh(), "right", b.id), "left", a.id);
    expect(state.matched).toEqual([]);
    expect(state.wrong).toEqual({ left: a.id, right: b.id });
    expect(state.selected).toEqual({ left: null, right: null });
    state = tap(state, "left", b.id);
    expect(state.wrong).toBeNull();
  });

  it("unselects on a second tap, and ignores matched words", () => {
    const [a] = fresh().pairs;
    expect(tap(tap(fresh(), "left", a.id), "left", a.id).selected.left).toBeNull();
    const matched = tap(tap(fresh(), "left", a.id), "right", a.id);
    expect(tap(matched, "right", a.id)).toBe(matched);
  });

  it("is done once all 3 pairs are matched", () => {
    let state = fresh();
    for (const pair of state.pairs) {
      expect(matchDone(state)).toBe(false);
      state = tap(tap(state, "left", pair.id), "right", pair.id);
    }
    expect(matchDone(state)).toBe(true);
  });
});
