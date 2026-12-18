import { describe, expect, it } from "vitest";
import { checkAnswer } from "@/lib/answers";
import { exerciseSchema, lessonFileSchema } from "@/lib/content/schema";
import { loadContent } from "@/lib/content/load";
import type { StoredExercise } from "@/lib/exercises";
import { buildExplainPrompt } from "@/lib/ai/prompt";
import { matchSpoken, spokenKey } from "@/lib/game/matching";
import { accuracy, lessonXp } from "@/lib/game/xp";
import { listenProblem, transcriptOf, type RecognitionResultEvent } from "@/lib/speech";
import { answerSchema, explainSchema } from "@/lib/validation";

// The speaking exercise (DECISIONS.md §7, §8, §10): matching what speech
// recognition heard, the content rules, "Can't speak now" and the helpers.

const speaking = loadContent()
  .bundles[0].lessons.flatMap((lesson) => lesson.exercises.map((e, i) => ({ ...e, order: i + 1 }) as StoredExercise))
  .filter((exercise) => exercise.type === "SPEAKING");
const byId = (id: string) => speaking.find((exercise) => exercise.id === id)!;

describe("matchSpoken", () => {
  it("accepts the sentence as said, whatever the capitals and punctuation", () => {
    expect(matchSpoken("Mir geht es gut, danke.", "Mir geht es gut, danke.").correct).toBe(true);
    expect(matchSpoken("mir geht es gut danke", "Mir geht es gut, danke.").correct).toBe(true);
    expect(matchSpoken("MIR GEHT ES GUT DANKE!", "Mir geht es gut, danke.").correct).toBe(true);
  });

  it("counts a number as digits or as a word", () => {
    expect(matchSpoken("Ich bin 10 Jahre alt", "Ich bin zehn Jahre alt.").correct).toBe(true);
    expect(matchSpoken("ich bin zehn Jahre alt", "Ich bin 10 Jahre alt.").correct).toBe(true);
    expect(matchSpoken("Zwei plus 3 ist 5", "Zwei plus drei ist fünf").correct).toBe(true);
    expect(matchSpoken("Ich bin 12 Jahre alt", "Ich bin zwölf Jahre alt.").correct).toBe(true);
    expect(matchSpoken("Ich bin 11 Jahre alt", "Ich bin zehn Jahre alt.").correct).toBe(false);
  });

  it("treats ä/ae and ß/ss as the same", () => {
    expect(matchSpoken("Ich moechte einen Kaffee bitte", "Ich möchte einen Kaffee, bitte.").correct).toBe(true);
    expect(matchSpoken("Der Tee ist heiss", "Der Tee ist heiß").correct).toBe(true);
  });

  it("still needs the right words in the right order", () => {
    expect(matchSpoken("Ich möchte ein Kaffee bitte", "Ich möchte einen Kaffee, bitte.").correct).toBe(false);
    expect(matchSpoken("Das ist meine Vater", "Das ist mein Vater.").correct).toBe(false);
    expect(matchSpoken("Ist das mein Vater", "Das ist mein Vater.").correct).toBe(false);
    expect(matchSpoken("Das ist mein", "Das ist mein Vater.").correct).toBe(false);
  });

  it("never accepts nothing", () => {
    expect(matchSpoken("", "Das ist mein Vater.").correct).toBe(false);
    expect(matchSpoken(" .,! ", "Das ist mein Vater.").correct).toBe(false);
  });

  it("gives no notes, since nothing was typed", () => {
    expect(matchSpoken("das ist mein vater", "Das ist mein Vater.").notes).toEqual([]);
    expect(spokenKey("Ich bin Zehn Jahre alt!")).toBe("ich bin 10 jahre alt");
  });
});

describe("speaking on the real content", () => {
  it("has one speaking exercise per lesson", () => {
    expect(speaking.map((exercise) => exercise.id)).toEqual(["de-u1-l1-e9", "de-u1-l2-e9", "de-u1-l3-e9", "de-u2-l1-e9", "de-u2-l2-e9"]);
  });

  it("checks what was heard, and shows the sentence as the right answer", () => {
    expect(checkAnswer(byId("de-u1-l2-e9"), "ich bin 10 Jahre alt")).toEqual({
      correct: true,
      correctAnswer: "Ich bin zehn Jahre alt.",
      note: null,
    });
    expect(checkAnswer(byId("de-u1-l2-e9"), "Ich bin acht Jahre alt")).toMatchObject({ correct: false, correctAnswer: "Ich bin zehn Jahre alt." });
  });

  it("refuses a word list", () => {
    expect(() => checkAnswer(byId("de-u2-l2-e9"), ["Das", "ist"])).toThrow();
  });

  it("tells Gemini the answer came from speech recognition", () => {
    const prompt = buildExplainPrompt(byId("de-u2-l2-e9"), "Das ist meine Vater");
    expect(prompt.user).toContain("speech recognition");
    expect(prompt.user).toContain('Sentence to say: "Das ist mein Vater."');
    expect(prompt.user).toContain('Speech recognition heard: "Das ist meine Vater"');
  });
});

describe("speaking content rules", () => {
  const exercises = [
    { id: "x-e1", type: "WORD_BANK", prompt: "Translate: “This is my father.”", data: { words: ["Das", "ist", "mein", "Vater", "Mutter"], answer: ["Das", "ist", "mein", "Vater"] } },
  ];
  const learn = {
    cards: [
      { de: "Vater", article: "der", en: "the father" },
      { de: "Das ist", en: "This is" },
      { de: "mein", en: "my" },
    ],
    tip: { title: "mein", body: "mein goes with der and das nouns." },
  };
  const check = (data: unknown) => {
    const result = lessonFileSchema.safeParse({
      id: "x",
      unitId: "u",
      order: 1,
      title: "T",
      xpReward: 10,
      learn,
      exercises: [...exercises, { id: "x-e2", type: "SPEAKING", prompt: "Say this in German.", data }],
    });
    return result.success ? "ok" : result.error.issues.map((issue) => issue.message).join("; ");
  };

  it("accepts a sentence made of the lesson's own words", () => {
    expect(check({ text: "Das ist mein Vater.", translation: "This is my father." })).toBe("ok");
  });

  it("refuses a word the lesson hasn't taught", () => {
    expect(check({ text: "Das ist mein Bruder.", translation: "This is my brother." })).toMatch(/"Bruder" isn't used/);
  });

  it("needs the English meaning", () => {
    expect(exerciseSchema.safeParse({ id: "x-e2", type: "SPEAKING", prompt: "Say it.", data: { text: "Das ist mein Vater." } }).success).toBe(false);
  });
});

describe("Can't speak now", () => {
  it("is accepted by the answer endpoint as { exerciseId, skip: true } only", () => {
    expect(answerSchema.safeParse({ exerciseId: "x", skip: true }).success).toBe(true);
    expect(answerSchema.safeParse({ exerciseId: "x", skip: false }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: "Hallo", skip: true }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x" }).success).toBe(false);
    expect(answerSchema.safeParse({ exerciseId: "x", answer: "Hallo" }).success).toBe(true);
  });

  it("can't be sent to Explain my mistake", () => {
    expect(explainSchema.safeParse({ exerciseId: "x", skip: true }).success).toBe(false);
  });

  it("counts against neither accuracy nor the perfect bonus", () => {
    // 9 exercises, 1 skipped, the other 8 right: perfect.
    expect(lessonXp({ correctCount: 8, totalCount: 9, xpReward: 10, skippedCount: 1 })).toEqual({
      correct: 8,
      completion: 10,
      perfectBonus: 5,
      total: 23,
    });
    expect(accuracy(8, 9 - 1)).toBe(1);
  });

  it("earns nothing itself, and a wrong answer elsewhere still cancels the bonus", () => {
    expect(lessonXp({ correctCount: 7, totalCount: 9, xpReward: 10, skippedCount: 1 })).toMatchObject({ correct: 7, perfectBonus: 0, total: 17 });
  });

  it("doesn't undo a hint's effect on the bonus", () => {
    expect(lessonXp({ correctCount: 8, totalCount: 9, xpReward: 10, skippedCount: 1, hintsUsed: 1 }).perfectBonus).toBe(0);
  });
});

describe("speech recognition helpers", () => {
  const event = (...parts: [string, boolean][]): RecognitionResultEvent => ({
    resultIndex: 0,
    results: Object.assign(
      parts.map(([transcript, isFinal]) => Object.assign([{ transcript }], { isFinal })),
      { length: parts.length },
    ),
  });

  it("joins what was heard, and says whether it's final", () => {
    expect(transcriptOf(event(["Das ist", false]))).toEqual({ text: "Das ist", final: false });
    expect(transcriptOf(event(["Das ist ", true], [" mein  Vater", true]))).toEqual({ text: "Das ist mein Vater", final: true });
  });

  it("turns error codes into what the learner is told", () => {
    expect(listenProblem("not-allowed")).toBe("blocked");
    expect(listenProblem("service-not-allowed")).toBe("blocked");
    expect(listenProblem("no-speech")).toBe("no-speech");
    expect(listenProblem("audio-capture")).toBe("no-mic");
    expect(listenProblem("network")).toBe("network");
    expect(listenProblem("language-not-supported")).toBe("failed");
    expect(listenProblem("aborted")).toBeNull();
  });
});
