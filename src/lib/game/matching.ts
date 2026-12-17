// Answer matching (DECISIONS.md §7). Pure functions, no database.
//
// Typed answers (fill in the blank, listening):
// - Extra spaces and all punctuation are ignored. Apostrophes and hyphens are
//   part of words, and ’ counts the same as '.
// - ae/oe/ue/ss for ä/ö/ü/ß is correct, with a spelling note.
// - A listed noun typed in lower case is correct, with a note.
// - A wrong capital on the first letter of the answer is correct, with a note.
// - Any other difference in capitals, a wrong word (articles included), or a
//   missing or extra word is wrong.

export type NoteKind = "SPELLING" | "NOUN_CAPITAL" | "FIRST_CAPITAL";

export type MatchResult = {
  correct: boolean;
  /** What the learner should be told even though the answer counts as correct. */
  notes: NoteKind[];
  /** The accepted answer the learner's input matched, as written in the content. */
  matched: string | null;
};

const WRONG: MatchResult = { correct: false, notes: [], matched: null };

// Sentence punctuation and quotation marks. Not the apostrophe or the hyphen.
const PUNCTUATION = /[.,!?;:…"“”„«»‹›()[\]¿¡–—]|(?:^|\s)['‘’‚]|['‘’‚](?=\s|$)/g;
const APOSTROPHES = /[’ʼ´`]/g;

/** Unicode NFC, one kind of apostrophe, no punctuation, single spaces. */
export function normalise(text: string): string {
  return text
    .normalize("NFC")
    .replace(APOSTROPHES, "'")
    .replace(PUNCTUATION, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const FOLDS: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss", ẞ: "SS" };

/** Writes ä/ö/ü/ß the way an English keyboard can: ae/oe/ue/ss. */
export function foldUmlauts(word: string): string {
  return word.replace(/[äöüÄÖÜßẞ]/g, (char) => FOLDS[char]);
}

function swapFirstCase(word: string): string {
  const first = word.charAt(0);
  const swapped = first === first.toUpperCase() ? first.toLowerCase() : first.toUpperCase();
  return swapped + word.slice(1);
}

function lowerFirst(word: string): string {
  return word.charAt(0).toLowerCase() + word.slice(1);
}

/** Compares one expected word with one typed word. Returns the notes it needs, or null if it's wrong. */
function matchWord(expected: string, given: string, isFirstWord: boolean, nouns: ReadonlySet<string>): NoteKind[] | null {
  // The word as written, and (if it has ä/ö/ü/ß) as typed on an English keyboard.
  const forms: Array<[form: string, notes: NoteKind[]]> = [[expected, []]];
  const folded = foldUmlauts(expected);
  if (folded !== expected) forms.push([folded, ["SPELLING"]]);

  for (const [form, notes] of forms) {
    if (given === form) return notes;
    // A listed noun typed with a small first letter.
    if (nouns.has(expected) && lowerFirst(form) !== form && given === lowerFirst(form)) {
      return [...notes, "NOUN_CAPITAL"];
    }
    // The first letter of the answer in the wrong case, either way round.
    if (isFirstWord && given === swapFirstCase(form)) return [...notes, "FIRST_CAPITAL"];
  }
  return null;
}

function matchOne(given: string, expected: string, nouns: ReadonlySet<string>): MatchResult {
  const givenWords = normalise(given).split(" ").filter(Boolean);
  const expectedWords = normalise(expected).split(" ").filter(Boolean);
  if (givenWords.length === 0 || givenWords.length !== expectedWords.length) return WRONG;

  const notes = new Set<NoteKind>();
  for (let i = 0; i < expectedWords.length; i++) {
    const wordNotes = matchWord(expectedWords[i], givenWords[i], i === 0, nouns);
    if (wordNotes === null) return WRONG;
    wordNotes.forEach((note) => notes.add(note));
  }
  return { correct: true, notes: [...notes], matched: expected };
}

/**
 * Checks a typed answer against the answer and any other accepted answers.
 * An exact match (no notes) wins over a match that needs a note.
 */
export function matchTyped(
  given: string,
  expected: string,
  options: { alternatives?: readonly string[]; nouns?: readonly string[] } = {},
): MatchResult {
  const nouns = new Set((options.nouns ?? []).map((noun) => noun.normalize("NFC")));
  let best: MatchResult = WRONG;
  for (const candidate of [expected, ...(options.alternatives ?? [])]) {
    const result = matchOne(given, candidate, nouns);
    if (result.correct && result.notes.length === 0) return result;
    if (result.correct && !best.correct) best = result;
  }
  return best;
}

/** Multiple choice: the tapped option must be the answer. */
export function matchChoice(given: string, answer: string): MatchResult {
  return given.normalize("NFC") === answer.normalize("NFC") ? { correct: true, notes: [], matched: answer } : WRONG;
}

/** Word bank: the same words in the same order. */
export function matchWordOrder(given: readonly string[], answer: readonly string[]): MatchResult {
  const same =
    given.length === answer.length && given.every((word, i) => word.normalize("NFC") === answer[i].normalize("NFC"));
  return same ? { correct: true, notes: [], matched: answer.join(" ") } : WRONG;
}

const NOTE_TEXT: Record<NoteKind, string> = {
  NOUN_CAPITAL: "German nouns always start with a capital letter.",
  FIRST_CAPITAL: "Watch the capital letter at the start.",
  SPELLING: "Try typing ä, ö, ü and ß instead of ae, oe, ue and ss.",
};

/** The note shown with a correct answer, or null if there's nothing to say. */
export function formatNote(result: MatchResult): string | null {
  if (!result.correct || result.notes.length === 0 || result.matched === null) return null;
  const order: NoteKind[] = ["NOUN_CAPITAL", "FIRST_CAPITAL", "SPELLING"];
  const sentences = order.filter((kind) => result.notes.includes(kind)).map((kind) => NOTE_TEXT[kind]);
  return `${sentences.join(" ")} Spelled properly: “${result.matched}”`;
}
