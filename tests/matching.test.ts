import { describe, expect, it } from "vitest";
import { foldUmlauts, formatNote, matchChoice, matchTyped, matchWordOrder, normalise } from "@/lib/game/matching";

const typed = (given: string, expected: string, options?: Parameters<typeof matchTyped>[2]) =>
  matchTyped(given, expected, options);

describe("normalise", () => {
  it("collapses spaces and trims", () => {
    expect(normalise("  Guten    Tag \n")).toBe("Guten Tag");
  });

  it("removes all punctuation, wherever it is", () => {
    expect(normalise("Wie geht es dir?")).toBe("Wie geht es dir");
    expect(normalise("Ja, bitte!")).toBe("Ja bitte");
    expect(normalise("„Hallo“ … sagt sie.")).toBe("Hallo sagt sie");
    expect(normalise("Mir geht es gut; danke")).toBe("Mir geht es gut danke");
  });

  it("keeps apostrophes and hyphens inside words, with ’ turned into '", () => {
    expect(normalise("Wie geht’s?")).toBe("Wie geht's");
    expect(normalise("Wie geht's?")).toBe("Wie geht's");
    expect(normalise("E-Mail")).toBe("E-Mail");
  });

  it("uses one form for ü however it was typed", () => {
    const decomposed = "Bru\u0308der"; // u + combining diaeresis, as some keyboards send it
    expect(decomposed).not.toBe("Brüder");
    expect(normalise(decomposed)).toBe("Brüder");
  });
});

describe("foldUmlauts", () => {
  it("writes ä ö ü ß as ae oe ue ss, keeping capitals", () => {
    expect(foldUmlauts("Brüder heißen Ärzte Öl")).toBe("Brueder heissen Aerzte Oel");
  });
});

describe("matchTyped: exact answers", () => {
  it("accepts the answer as written, without a note", () => {
    expect(typed("kommst", "kommst")).toEqual({ correct: true, notes: [], matched: "kommst" });
  });

  it("ignores extra spaces and punctuation", () => {
    expect(typed("  Wie   geht es dir ", "Wie geht es dir?").correct).toBe(true);
    expect(typed("Ich bin acht Jahre alt", "Ich bin acht Jahre alt.").notes).toEqual([]);
    expect(typed("Ja bitte", "Ja, bitte.").correct).toBe(true);
    expect(typed("Ja, bitte!", "Ja bitte").correct).toBe(true);
  });

  it("treats curly and straight apostrophes the same", () => {
    expect(typed("Wie geht’s", "Wie geht's?")).toMatchObject({ correct: true, notes: [] });
    expect(typed("Wie geht's", "Wie geht’s?")).toMatchObject({ correct: true, notes: [] });
  });

  it("accepts other accepted answers", () => {
    expect(typed("Tschüs", "Tschüss", { alternatives: ["Tschüs"] })).toEqual({
      correct: true,
      notes: [],
      matched: "Tschüs",
    });
  });

  it("prefers an exact alternative over a forgiving match on the main answer", () => {
    // "Tschuess" only matches the main answer, through ae/oe/ue/ss, so the note stays.
    expect(typed("Tschuess", "Tschüss", { alternatives: ["Tschüs"] }).notes).toEqual(["SPELLING"]);
    // "Tschüs" matches the alternative exactly, so no note.
    expect(typed("Tschüs", "Tschüss", { alternatives: ["Tschüs"] }).notes).toEqual([]);
  });
});

describe("matchTyped: umlauts and ß", () => {
  it("accepts ae/oe/ue/ss with a spelling note", () => {
    expect(typed("Brueder", "Brüder", { nouns: ["Brüder"] })).toMatchObject({ correct: true, notes: ["SPELLING"] });
    expect(typed("heisse", "heiße")).toMatchObject({ correct: true, notes: ["SPELLING"] });
    expect(typed("Der Tee ist heiss", "Der Tee ist heiß.")).toMatchObject({ correct: true, notes: ["SPELLING"] });
    expect(typed("Moechte", "Möchte")).toMatchObject({ correct: true, notes: ["SPELLING"] });
  });

  it("folds capital umlauts too", () => {
    expect(typed("Aepfel", "Äpfel", { nouns: ["Äpfel"] })).toMatchObject({ correct: true, notes: ["SPELLING"] });
  });

  it("doesn't accept the umlaut simply left off", () => {
    expect(typed("Bruder", "Brüder", { nouns: ["Brüder"] }).correct).toBe(false);
    expect(typed("heise", "heiße").correct).toBe(false);
  });
});

describe("matchTyped: capitals", () => {
  it("accepts a listed noun in lower case, with a noun note", () => {
    expect(typed("Ich trinke wasser", "Ich trinke Wasser.", { nouns: ["Wasser"] })).toMatchObject({
      correct: true,
      notes: ["NOUN_CAPITAL"],
    });
  });

  it("prefers the noun note when the answer is a single noun", () => {
    expect(typed("brüder", "Brüder", { nouns: ["Brüder"] })).toMatchObject({ correct: true, notes: ["NOUN_CAPITAL"] });
  });

  it("combines a lower-case noun with ae/oe/ue/ss", () => {
    const result = typed("brueder", "Brüder", { nouns: ["Brüder"] });
    expect(result.correct).toBe(true);
    expect([...result.notes].sort()).toEqual(["NOUN_CAPITAL", "SPELLING"]);
  });

  it("accepts a missing capital on the first letter, with a 'start with a capital' note", () => {
    expect(typed("guten Tag", "Guten Tag", { nouns: ["Tag"] })).toMatchObject({ correct: true, notes: ["MISSING_CAPITAL"] });
    expect(typed("wie geht es dir?", "Wie geht es dir?")).toMatchObject({ correct: true, notes: ["MISSING_CAPITAL"] });
  });

  it("accepts an extra capital on the first letter, with a 'no capital here' note", () => {
    // Phones often capitalise the first letter of a one-word answer, even mid-sentence.
    expect(typed("Bin", "bin")).toMatchObject({ correct: true, notes: ["EXTRA_CAPITAL"] });
    expect(typed("Kommst", "kommst")).toMatchObject({ correct: true, notes: ["EXTRA_CAPITAL"] });
  });

  it("rejects a lower-case word that isn't a listed noun", () => {
    expect(typed("Ich trinke wasser", "Ich trinke Wasser.").correct).toBe(false);
  });

  it("rejects any other difference in capitals", () => {
    expect(typed("guten tag", "Guten Tag", { nouns: [] }).correct).toBe(false);
    expect(typed("Ich Bin acht Jahre alt", "Ich bin acht Jahre alt.", { nouns: ["Jahre"] }).correct).toBe(false);
    expect(typed("GUTEN TAG", "Guten Tag", { nouns: ["Tag"] }).correct).toBe(false);
    expect(typed("kOMMST", "kommst").correct).toBe(false);
  });

  it("only forgives the noun's first letter", () => {
    expect(typed("BRÜDER", "Brüder", { nouns: ["Brüder"] }).correct).toBe(false);
  });
});

describe("matchTyped: wrong answers", () => {
  it("needs the right article", () => {
    expect(typed("die", "das").correct).toBe(false);
    expect(typed("der Brot", "das Brot", { nouns: ["Brot"] }).correct).toBe(false);
  });

  it("needs every word, and no extra ones", () => {
    expect(typed("Ich bin acht alt", "Ich bin acht Jahre alt.").correct).toBe(false);
    expect(typed("Ich bin acht Jahre alt heute", "Ich bin acht Jahre alt.").correct).toBe(false);
  });

  it("rejects an empty answer or one that is only punctuation", () => {
    expect(typed("", "bin").correct).toBe(false);
    expect(typed("  ?! ", "bin").correct).toBe(false);
  });

  it("returns no notes and no match when wrong", () => {
    expect(typed("sind", "bist")).toEqual({ correct: false, notes: [], matched: null });
  });
});

describe("matchChoice and matchWordOrder", () => {
  it("needs the exact option", () => {
    expect(matchChoice("Guten Morgen", "Guten Morgen").correct).toBe(true);
    expect(matchChoice("Guten Abend", "Guten Morgen").correct).toBe(false);
    expect(matchChoice("fu\u0308nf", "fünf").correct).toBe(true);
  });

  it("needs the same words in the same order", () => {
    expect(matchWordOrder(["Ich", "heiße", "Anna"], ["Ich", "heiße", "Anna"]).correct).toBe(true);
    expect(matchWordOrder(["Anna", "heiße", "Ich"], ["Ich", "heiße", "Anna"]).correct).toBe(false);
    expect(matchWordOrder(["Ich", "heiße"], ["Ich", "heiße", "Anna"]).correct).toBe(false);
    expect(matchWordOrder(["Ich", "heiße", "Anna", "du"], ["Ich", "heiße", "Anna"]).correct).toBe(false);
  });
});

describe("formatNote", () => {
  it("says nothing for an exact or wrong answer", () => {
    expect(formatNote(typed("bin", "bin"))).toBeNull();
    expect(formatNote(typed("sind", "bin"))).toBeNull();
  });

  it("names the slip and ends with the proper spelling", () => {
    expect(formatNote(typed("Bin", "bin"))).toBe("No capital here: “bin”");
    expect(formatNote(typed("guten Tag", "Guten Tag"))).toBe("Start with a capital letter: “Guten Tag”");
    expect(formatNote(typed("heisse", "heiße"))).toBe("Use ä, ö, ü and ß instead of ae, oe, ue and ss: “heiße”");
    expect(formatNote(typed("wasser", "Wasser", { nouns: ["Wasser"] }))).toBe(
      "German nouns start with a capital letter: “Wasser”",
    );
  });

  it("lists every slip when there is more than one", () => {
    expect(formatNote(typed("brueder", "Brüder", { nouns: ["Brüder"] }))).toBe(
      "German nouns start with a capital letter. Use ä, ö, ü and ß instead of ae, oe, ue and ss: “Brüder”",
    );
  });
});
