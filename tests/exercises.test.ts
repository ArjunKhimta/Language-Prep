import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { shuffle, toClientExercise, type StoredExercise } from "@/lib/exercises";

const allExercises: StoredExercise[] = loadContent().bundles.flatMap((bundle) =>
  bundle.lessons.flatMap((lesson) =>
    lesson.exercises.map((exercise, index) => ({ ...exercise, order: index + 1 })),
  ),
);

describe("toClientExercise", () => {
  it("never sends answer fields, for every exercise in the content", () => {
    for (const exercise of allExercises) {
      const client = toClientExercise(exercise);
      const keys = Object.keys(client.data);
      expect(keys).not.toContain("answer");
      expect(keys).not.toContain("alternatives");
      expect(keys).not.toContain("nouns");
    }
  });

  it("sends only what each type needs to render", () => {
    const seen = new Map<string, string[]>();
    for (const exercise of allExercises) {
      seen.set(exercise.type, Object.keys(toClientExercise(exercise).data).sort());
    }
    expect(Object.fromEntries(seen)).toEqual({
      MULTIPLE_CHOICE: ["options"],
      WORD_BANK: ["words"],
      FILL_BLANK: ["sentence"],
      LISTENING: ["text"], // the documented exception: the browser reads it aloud
      SPEAKING: ["text", "translation"], // the learner has to read it out
    });
  });

  it("shuffles multiple choice options and word bank words without losing any", () => {
    const alwaysZero = () => 0; // always swaps with index 0: deterministic, and never leaves the order unchanged
    for (const exercise of allExercises) {
      const client = toClientExercise(exercise, alwaysZero);
      if (client.type === "MULTIPLE_CHOICE") {
        const original = (exercise.data as { options: string[] }).options;
        expect([...client.data.options].sort()).toEqual([...original].sort());
        expect(client.data.options).not.toEqual(original);
      }
      if (client.type === "WORD_BANK") {
        const original = (exercise.data as { words: string[] }).words;
        expect([...client.data.words].sort()).toEqual([...original].sort());
      }
    }
  });

  it("keeps id, order, type and prompt", () => {
    const exercise = allExercises[0];
    expect(toClientExercise(exercise)).toMatchObject({
      id: exercise.id,
      order: exercise.order,
      type: exercise.type,
      prompt: exercise.prompt,
    });
  });

  it("throws on stored data that doesn't match the type", () => {
    expect(() =>
      toClientExercise({ id: "x", order: 1, type: "MULTIPLE_CHOICE", prompt: "Q", data: { words: [] } }),
    ).toThrow();
  });
});

describe("shuffle", () => {
  it("returns a new array with the same items", () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items);
    expect(result).not.toBe(items);
    expect([...result].sort()).toEqual(items);
  });
});
