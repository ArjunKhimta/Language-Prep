import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadContent } from "@/lib/content/load";
import { exerciseSchema, learnCardSchema, lessonFileSchema } from "@/lib/content/schema";

describe("the real content in content/", () => {
  const content = loadContent(); // throws, failing the test, if any file is invalid
  const german = content.bundles.find((b) => b.course.id === "de");

  it("has a German course with at least 3 lessons", () => {
    expect(german).toBeDefined();
    expect(german!.course.isAvailable).toBe(true);
    expect(german!.lessons.length).toBeGreaterThanOrEqual(3);
  });

  it("uses all five exercise types", () => {
    const types = new Set(german!.lessons.flatMap((l) => l.exercises.map((e) => e.type)));
    expect(types).toEqual(new Set(["MULTIPLE_CHOICE", "WORD_BANK", "FILL_BLANK", "LISTENING", "SPEAKING"]));
  });

  it("orders lessons by unit, then lesson", () => {
    expect(german!.lessons.map((l) => l.id)).toEqual(["de-u1-l1", "de-u1-l2", "de-u1-l3", "de-u2-l1", "de-u2-l2"]);
  });

  it("gives every lesson 3–5 Learn cards and a tip", () => {
    for (const lesson of german!.lessons) {
      expect(lesson.learn.cards.length, lesson.id).toBeGreaterThanOrEqual(3);
      expect(lesson.learn.cards.length, lesson.id).toBeLessThanOrEqual(5);
      expect(lesson.learn.tip.body.length, lesson.id).toBeGreaterThan(0);
    }
  });

  it("shows the article on every noun card that the exercises use as a noun", () => {
    const family = german!.lessons.find((l) => l.id === "de-u2-l2")!;
    expect(family.learn.cards.find((c) => c.de === "Bruder")).toMatchObject({ article: "der", plural: "Brüder" });
    const food = german!.lessons.find((l) => l.id === "de-u2-l1")!;
    expect(food.learn.cards.every((c) => c.article)).toBe(true);
  });

  it("lists Spanish and French as coming soon", () => {
    const soon = content.courses.filter((c) => !c.isAvailable).map((c) => c.id);
    expect(soon.sort()).toEqual(["es", "fr"]);
  });
});

describe("exercise checks", () => {
  const ok = (exercise: unknown) => exerciseSchema.safeParse(exercise).success;
  const mc = { id: "x-e1", type: "MULTIPLE_CHOICE", prompt: "Q", data: { options: ["a", "b", "c", "d"], answer: "a" } };

  it("needs a multiple choice answer that is one of exactly 4 different options", () => {
    expect(ok(mc)).toBe(true);
    expect(ok({ ...mc, data: { ...mc.data, answer: "z" } })).toBe(false);
    expect(ok({ ...mc, data: { options: ["a", "b", "c"], answer: "a" } })).toBe(false);
    expect(ok({ ...mc, data: { options: ["a", "a", "c", "d"], answer: "a" } })).toBe(false);
  });

  it("needs every word bank answer word in the bank, plus a distractor", () => {
    const wb = { id: "x-e2", type: "WORD_BANK", prompt: "Q", data: { words: ["Ich", "bin", "du"], answer: ["Ich", "bin"] } };
    expect(ok(wb)).toBe(true);
    expect(ok({ ...wb, data: { words: ["Ich", "bin"], answer: ["Ich", "bin"] } })).toBe(false); // no distractor
    expect(ok({ ...wb, data: { words: ["Ich", "bin", "du"], answer: ["Ich", "Ich"] } })).toBe(false); // "Ich" only once
  });

  it("needs exactly one gap in a fill-in-the-blank sentence", () => {
    const fb = { id: "x-e3", type: "FILL_BLANK", prompt: "Q", data: { sentence: "Ich ___ Tom.", answer: "bin" } };
    expect(ok(fb)).toBe(true);
    expect(ok({ ...fb, data: { sentence: "Ich bin Tom.", answer: "bin" } })).toBe(false);
    expect(ok({ ...fb, data: { sentence: "___ ___ Tom.", answer: "bin" } })).toBe(false);
  });

  it("needs listed nouns to be capitalised and to appear in the answer", () => {
    const li = { id: "x-e4", type: "LISTENING", prompt: "Q", data: { text: "Ich trinke Wasser.", nouns: ["Wasser"] } };
    expect(ok(li)).toBe(true);
    expect(ok({ ...li, data: { text: "Ich trinke Wasser.", nouns: ["Brot"] } })).toBe(false);
    expect(ok({ ...li, data: { text: "Ich trinke wasser.", nouns: ["wasser"] } })).toBe(false);
  });

  it("rejects unknown exercise types", () => {
    expect(ok({ ...mc, type: "MATCH_PAIRS" })).toBe(false);
  });
});

describe("cross-file checks", () => {
  function writeContent(lessons: Record<string, unknown>) {
    const dir = mkdtempSync(path.join(tmpdir(), "lp-content-"));
    writeFileSync(path.join(dir, "courses.json"), JSON.stringify([{ id: "de", languageCode: "de", name: "German", isAvailable: true }]));
    mkdirSync(path.join(dir, "de", "lessons"), { recursive: true });
    writeFileSync(path.join(dir, "de", "units.json"), JSON.stringify([{ id: "de-u1", order: 1, title: "Basics" }]));
    for (const [file, lesson] of Object.entries(lessons)) {
      writeFileSync(path.join(dir, "de", "lessons", file), JSON.stringify(lesson));
    }
    return dir;
  }
  const exercise = (id: string) => ({ id, type: "LISTENING", prompt: "Q", data: { text: "Hallo" } });
  const learn = { cards: [{ de: "Hallo", en: "Hello" }, { de: "Hallo", en: "Hi" }, { de: "Hallo", en: "Hey" }], tip: { title: "T", body: "B" } };
  const lesson = (id: string, order: number, exerciseId: string, unitId = "de-u1") => ({
    id, unitId, order, title: "T", xpReward: 10, learn, exercises: [exercise(exerciseId)],
  });

  it("loads valid files", () => {
    const dir = writeContent({ "a.json": lesson("de-u1-l1", 1, "e1"), "b.json": lesson("de-u1-l2", 2, "e2") });
    expect(loadContent(dir).bundles[0].lessons).toHaveLength(2);
  });

  it("rejects an exercise id used twice", () => {
    const dir = writeContent({ "a.json": lesson("de-u1-l1", 1, "e1"), "b.json": lesson("de-u1-l2", 2, "e1") });
    expect(() => loadContent(dir)).toThrow(/"e1" is already used/);
  });

  it("rejects two lessons in the same position", () => {
    const dir = writeContent({ "a.json": lesson("de-u1-l1", 1, "e1"), "b.json": lesson("de-u1-l2", 1, "e2") });
    expect(() => loadContent(dir)).toThrow(/has order 1/);
  });

  it("rejects a lesson in a unit that doesn't exist", () => {
    const dir = writeContent({ "a.json": lesson("de-u1-l1", 1, "e1", "de-u9") });
    expect(() => loadContent(dir)).toThrow(/"de-u9" isn't in units.json/);
  });
});

describe("Learn step checks", () => {
  const exercises = [
    { id: "x-e1", type: "MULTIPLE_CHOICE", prompt: "How do you say “the bread”?", data: { options: ["das Brot", "der Brot", "die Brot", "den Brot"], answer: "das Brot" } },
    { id: "x-e2", type: "LISTENING", prompt: "Type what you hear.", data: { text: "Ich trinke Wasser.", nouns: ["Wasser"] } },
  ];
  const tip = { title: "Articles", body: "Learn every noun with its article." };
  const cards = [
    { de: "Brot", article: "das", en: "the bread" },
    { de: "Wasser", article: "das", en: "the water" },
    { de: "Ich trinke", en: "I drink" },
  ];
  const check = (learn: unknown) => {
    const result = lessonFileSchema.safeParse({ id: "x", unitId: "u", order: 1, title: "T", xpReward: 10, learn, exercises });
    return result.success ? "ok" : result.error.issues.map((i) => i.message).join("; ");
  };

  it("accepts cards that only use the lesson's words", () => {
    expect(check({ cards, tip })).toBe("ok");
  });

  it("needs 3 to 5 cards and a short tip", () => {
    expect(check({ cards: cards.slice(0, 2), tip })).toMatch(/3 to 5 cards/);
    expect(check({ cards: [...cards, ...cards], tip })).toMatch(/3 to 5 cards/);
    expect(check({ cards, tip: { title: "T", body: "x".repeat(201) } })).toMatch(/keep the tip short/);
  });

  it("rejects a word that isn't in the lesson's exercises", () => {
    expect(check({ cards: [...cards.slice(0, 2), { de: "Ich esse", en: "I eat" }], tip })).toMatch(/"esse" doesn't appear/);
  });

  it("needs the article on a noun the exercises list as a noun", () => {
    expect(check({ cards: [cards[0], { de: "Wasser", en: "water" }, cards[2]], tip })).toMatch(/"Wasser" is a noun.*needs der, die or das/);
  });

  it("needs the same article as the right answers (wrong options don't count)", () => {
    expect(check({ cards: [{ de: "Brot", article: "der", en: "the bread" }, ...cards.slice(1)], tip })).toMatch(/exercises say "das Brot"/);
  });

  it("only puts articles and plurals on single capitalised nouns", () => {
    const ok = (card: unknown) => learnCardSchema.safeParse(card).success;
    expect(ok({ de: "Bruder", article: "der", plural: "Brüder", en: "the brother" })).toBe(true);
    expect(ok({ de: "bruder", article: "der", en: "the brother" })).toBe(false);
    expect(ok({ de: "Mein Bruder", article: "der", en: "my brother" })).toBe(false);
    expect(ok({ de: "Bruder", article: "dem", en: "the brother" })).toBe(false);
    expect(ok({ de: "Danke", plural: "Danken", en: "thanks" })).toBe(false);
  });
});
