import { describe, expect, it } from "vitest";
import { AnswerShapeError, answerToText, checkAnswer } from "@/lib/answers";
import { loadContent } from "@/lib/content/load";
import type { StoredExercise } from "@/lib/exercises";

const exercises: StoredExercise[] = loadContent().bundles.flatMap((bundle) =>
  bundle.lessons.flatMap((lesson) => lesson.exercises.map((exercise, index) => ({ ...exercise, order: index + 1 }))),
);
const byId = (id: string) => exercises.find((e) => e.id === id)!;

/** The answer each exercise expects, in the shape the client sends. */
function rightAnswer(exercise: StoredExercise): string | string[] {
  const data = exercise.data as Record<string, unknown>;
  switch (exercise.type) {
    case "LISTENING":
    case "SPEAKING":
      return data.text as string;
    default:
      return data.answer as string | string[];
  }
}

describe("checkAnswer on the real content", () => {
  it("marks every exercise correct with its own answer, with no note", () => {
    for (const exercise of exercises) {
      expect(checkAnswer(exercise, rightAnswer(exercise)), exercise.id).toMatchObject({ correct: true, note: null });
    }
  });

  it("marks every exercise wrong with an obviously wrong answer", () => {
    for (const exercise of exercises) {
      const wrong = exercise.type === "WORD_BANK" ? ["falsch"] : "falsch";
      expect(checkAnswer(exercise, wrong).correct, exercise.id).toBe(false);
    }
  });
});

describe("correctAnswer for each type", () => {
  it("multiple choice: the right option", () => {
    expect(checkAnswer(byId("de-u1-l1-e1"), "Gute Nacht")).toEqual({
      correct: false,
      correctAnswer: "Guten Morgen",
      note: null,
    });
  });

  it("word bank: the words as a sentence", () => {
    expect(checkAnswer(byId("de-u1-l1-e3"), ["Ich", "bin", "Anna"]).correctAnswer).toBe("Ich heiße Anna");
  });

  it("fill in the blank: the whole sentence with the gap filled", () => {
    expect(checkAnswer(byId("de-u1-l1-e4"), "bist").correctAnswer).toBe("Woher kommst du?");
  });

  it("listening: the text", () => {
    expect(checkAnswer(byId("de-u2-l1-e6"), "Ich trinke Wein").correctAnswer).toBe("Ich trinke Wasser.");
  });
});

describe("forgiving matches on the real content", () => {
  it("accepts a lower-case noun with a note", () => {
    const result = checkAnswer(byId("de-u2-l2-e7"), "brüder");
    expect(result.correct).toBe(true);
    expect(result.note).toBe("German nouns start with a capital letter: “Brüder”");
    expect(result.correctAnswer).toBe("Ich habe zwei Brüder.");
  });

  it("accepts a listening answer with no capital and no full stop, with a note", () => {
    const result = checkAnswer(byId("de-u2-l2-e6"), "das ist meine Mutter");
    expect(result).toMatchObject({ correct: true });
    expect(result.note).toBe("Start with a capital letter: “Das ist meine Mutter.”");
  });

  it("says 'no capital here' for a capitalised word in the middle of a sentence", () => {
    // The case from testing M3 on a phone: "Ich ___ Tom." answered "Bin".
    const result = checkAnswer(byId("de-u1-l1-e7"), "Bin");
    expect(result).toEqual({ correct: true, correctAnswer: "Ich bin Tom.", note: "No capital here: “bin”" });
  });

  it("accepts a curly apostrophe typed on a phone", () => {
    const exercise: StoredExercise = {
      id: "x",
      order: 1,
      type: "LISTENING",
      prompt: "Type what you hear.",
      data: { text: "Wie geht's?", nouns: [] },
    };
    expect(checkAnswer(exercise, "Wie geht’s?")).toMatchObject({ correct: true, note: null });
  });
});

describe("answer shapes", () => {
  it("refuses a list for a typed exercise and text for a word bank", () => {
    expect(() => checkAnswer(byId("de-u1-l1-e4"), ["kommst"])).toThrow(AnswerShapeError);
    expect(() => checkAnswer(byId("de-u1-l1-e3"), "Ich heiße Anna")).toThrow(AnswerShapeError);
  });

  it("stores a word bank answer as a sentence", () => {
    expect(answerToText(["Ich", "bin", "Anna"])).toBe("Ich bin Anna");
    expect(answerToText("bin")).toBe("bin");
  });
});
