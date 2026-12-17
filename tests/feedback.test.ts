import { describe, expect, it } from "vitest";
import { countUpValue } from "@/lib/count-up";
import { CORRECT_WORDS, SLIP_WORD, WRONG_WORDS, feedbackWord } from "@/lib/feedback-words";

describe("feedback words", () => {
  it("rotates through the correct words in turn", () => {
    const shown = CORRECT_WORDS.map((_, turn) => feedbackWord({ correct: true, note: null }, turn).de);
    expect(shown).toEqual(CORRECT_WORDS.map((w) => w.de));
    expect(feedbackWord({ correct: true, note: null }, CORRECT_WORDS.length)).toBe(CORRECT_WORDS[0]);
  });

  it("says Fast perfekt! for a correct answer with a slip", () => {
    expect(feedbackWord({ correct: true, note: "No capital here: “bin”" }, 3)).toBe(SLIP_WORD);
    expect(SLIP_WORD).toEqual({ de: "Fast perfekt!", en: "Almost perfect!" });
  });

  it("uses the wrong words for a wrong answer, never Fast", () => {
    for (let turn = 0; turn < 6; turn++) {
      const word = feedbackWord({ correct: false, note: null }, turn);
      expect(WRONG_WORDS).toContain(word);
      expect(word.de).not.toMatch(/fast/i);
    }
  });

  it("is the same word for the same turn, and copes with odd turn numbers", () => {
    expect(feedbackWord({ correct: true, note: null }, 4)).toBe(feedbackWord({ correct: true, note: null }, 4));
    expect(CORRECT_WORDS).toContain(feedbackWord({ correct: true, note: null }, -1));
    expect(CORRECT_WORDS).toContain(feedbackWord({ correct: true, note: null }, 2.7));
  });

  it("gives every word an English gloss", () => {
    for (const word of [...CORRECT_WORDS, ...WRONG_WORDS, SLIP_WORD]) expect(word.en.length).toBeGreaterThan(0);
  });
});

describe("count-up", () => {
  it("starts at 0 and ends exactly on the target", () => {
    expect(countUpValue(23, 0, 1000)).toBe(0);
    expect(countUpValue(23, 1000, 1000)).toBe(23);
    expect(countUpValue(23, 5000, 1000)).toBe(23);
  });

  it("only ever goes up, and never past the target", () => {
    let last = 0;
    for (let ms = 0; ms <= 1000; ms += 16) {
      const value = countUpValue(23, ms, 1000);
      expect(value).toBeGreaterThanOrEqual(last);
      expect(value).toBeLessThanOrEqual(23);
      last = value;
    }
  });

  it("eases out: most of the way there by half time", () => {
    expect(countUpValue(100, 500, 1000)).toBe(88);
  });

  it("shows the final number at once when there is no animation (reduced motion)", () => {
    expect(countUpValue(23, 0, 0)).toBe(23);
  });
});
