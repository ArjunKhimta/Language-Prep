import { exerciseDataSchemas, type ExerciseTypeName } from "@/lib/content/schema";

// The admin exercise form (DECISIONS.md §13): plain text fields in, exercise
// data out, and each content-rule error pointed at its field. Pure, so it's
// unit-tested; the content rules themselves run on the server.

export type ExerciseForm = {
  prompt: string;
  /** Multiple choice: the 4 options and which one is right. */
  options: [string, string, string, string];
  answerIndex: number;
  /** Word bank: the answer's words in order, and the extra (distractor) words, separated by spaces. */
  answerWords: string;
  extraWords: string;
  /** Fill in the blank: the sentence with ___, the answer, other accepted answers (one per line). */
  sentence: string;
  answer: string;
  alternatives: string;
  /** Fill in the blank and listening: nouns, separated by commas or spaces. */
  nouns: string;
  /** Listening and speaking: the German text. Speaking: its English meaning. */
  text: string;
  translation: string;
};

export type FormField = keyof ExerciseForm | "form";

export const EMPTY_FORM: ExerciseForm = {
  prompt: "",
  options: ["", "", "", ""],
  answerIndex: 0,
  answerWords: "",
  extraWords: "",
  sentence: "",
  answer: "",
  alternatives: "",
  nouns: "",
  text: "",
  translation: "",
};

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);
const nounList = (text: string) => text.split(/[\s,]+/).filter(Boolean);
const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

/** The form filled in from an exercise's stored data. */
export function formFromExercise(type: ExerciseTypeName, prompt: string, data: unknown): ExerciseForm {
  const form: ExerciseForm = { ...EMPTY_FORM, options: [...EMPTY_FORM.options], prompt };
  switch (type) {
    case "MULTIPLE_CHOICE": {
      const parsed = exerciseDataSchemas.MULTIPLE_CHOICE.safeParse(data);
      if (parsed.success) {
        form.options = [0, 1, 2, 3].map((i) => parsed.data.options[i] ?? "") as ExerciseForm["options"];
        form.answerIndex = Math.max(0, parsed.data.options.indexOf(parsed.data.answer));
      }
      break;
    }
    case "WORD_BANK": {
      const parsed = exerciseDataSchemas.WORD_BANK.safeParse(data);
      if (parsed.success) {
        const extra = [...parsed.data.words];
        for (const word of parsed.data.answer) {
          const at = extra.indexOf(word);
          if (at !== -1) extra.splice(at, 1);
        }
        form.answerWords = parsed.data.answer.join(" ");
        form.extraWords = extra.join(" ");
      }
      break;
    }
    case "FILL_BLANK": {
      const parsed = exerciseDataSchemas.FILL_BLANK.safeParse(data);
      if (parsed.success) {
        form.sentence = parsed.data.sentence;
        form.answer = parsed.data.answer;
        form.alternatives = parsed.data.alternatives.join("\n");
        form.nouns = parsed.data.nouns.join(", ");
      }
      break;
    }
    case "LISTENING": {
      const parsed = exerciseDataSchemas.LISTENING.safeParse(data);
      if (parsed.success) {
        form.text = parsed.data.text;
        form.nouns = parsed.data.nouns.join(", ");
      }
      break;
    }
    case "SPEAKING": {
      const parsed = exerciseDataSchemas.SPEAKING.safeParse(data);
      if (parsed.success) {
        form.text = parsed.data.text;
        form.translation = parsed.data.translation;
      }
      break;
    }
  }
  return form;
}

/** The exercise data the form describes, in the content file's shape. */
export function dataFromForm(type: ExerciseTypeName, form: ExerciseForm): Record<string, unknown> {
  switch (type) {
    case "MULTIPLE_CHOICE": {
      const options = form.options.map((option) => option.trim());
      return { options, answer: options[form.answerIndex] ?? "" };
    }
    case "WORD_BANK": {
      const answer = words(form.answerWords);
      return { words: [...answer, ...words(form.extraWords)], answer };
    }
    case "FILL_BLANK":
      return { sentence: form.sentence.trim(), answer: form.answer.trim(), alternatives: lines(form.alternatives), nouns: nounList(form.nouns) };
    case "LISTENING":
      return { text: form.text.trim(), nouns: nounList(form.nouns) };
    case "SPEAKING":
      return { text: form.text.trim(), translation: form.translation.trim() };
  }
}

/** Which form field an error from the server ("data.answer", "prompt" …) belongs to. */
export function formFieldFor(type: ExerciseTypeName, field: string): FormField {
  switch (field) {
    case "prompt":
      return "prompt";
    case "data.options":
      return "options";
    case "data.answer":
      return type === "MULTIPLE_CHOICE" ? "options" : type === "WORD_BANK" ? "answerWords" : "answer";
    case "data.words":
      return "extraWords";
    case "data.sentence":
      return "sentence";
    case "data.alternatives":
      return "alternatives";
    case "data.nouns":
      return "nouns";
    case "data.text":
      return "text";
    case "data.translation":
      return "translation";
    default:
      return "form";
  }
}

/** The fields each type's form shows. */
export const FORM_FIELDS: Record<ExerciseTypeName, FormField[]> = {
  MULTIPLE_CHOICE: ["prompt", "options"],
  WORD_BANK: ["prompt", "answerWords", "extraWords"],
  FILL_BLANK: ["prompt", "sentence", "answer", "alternatives", "nouns"],
  LISTENING: ["prompt", "text", "nouns"],
  SPEAKING: ["prompt", "text", "translation"],
};
