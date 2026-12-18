import { exerciseDataSchemas } from "@/lib/content/schema";
import type { StoredExercise } from "@/lib/exercises";
import { formatNote, matchChoice, matchSpoken, matchTyped, matchWordOrder, type MatchResult } from "@/lib/game/matching";

// Checks one answer against a stored exercise. Used by the lesson answer
// endpoint now and the review answer endpoint in M5.

export type GivenAnswer = string | string[];

export type CheckedAnswer = {
  correct: boolean;
  /** The right answer, ready to show. For fill in the blank, the whole sentence with the gap filled. */
  correctAnswer: string;
  /** Shown with a correct answer that needed a little forgiveness, e.g. ae for ä. */
  note: string | null;
};

export class AnswerShapeError extends Error {}

function expectText(answer: GivenAnswer): string {
  if (typeof answer !== "string") throw new AnswerShapeError("This exercise needs a typed or chosen answer");
  return answer;
}

function expectWords(answer: GivenAnswer): string[] {
  if (!Array.isArray(answer)) throw new AnswerShapeError("This exercise needs a list of words");
  return answer;
}

/** Throws AnswerShapeError when the answer's shape doesn't fit the exercise type. */
export function checkAnswer(exercise: StoredExercise, answer: GivenAnswer): CheckedAnswer {
  let result: MatchResult;
  let correctAnswer: string;

  switch (exercise.type) {
    case "MULTIPLE_CHOICE": {
      const data = exerciseDataSchemas.MULTIPLE_CHOICE.parse(exercise.data);
      result = matchChoice(expectText(answer), data.answer);
      correctAnswer = data.answer;
      break;
    }
    case "WORD_BANK": {
      const data = exerciseDataSchemas.WORD_BANK.parse(exercise.data);
      result = matchWordOrder(expectWords(answer), data.answer);
      correctAnswer = data.answer.join(" ");
      break;
    }
    case "FILL_BLANK": {
      const data = exerciseDataSchemas.FILL_BLANK.parse(exercise.data);
      result = matchTyped(expectText(answer), data.answer, { alternatives: data.alternatives, nouns: data.nouns });
      correctAnswer = data.sentence.replace("___", data.answer);
      break;
    }
    case "LISTENING": {
      const data = exerciseDataSchemas.LISTENING.parse(exercise.data);
      result = matchTyped(expectText(answer), data.text, { nouns: data.nouns });
      correctAnswer = data.text;
      break;
    }
    case "SPEAKING": {
      // `answer` is what the browser's speech recognition heard.
      const data = exerciseDataSchemas.SPEAKING.parse(exercise.data);
      result = matchSpoken(expectText(answer), data.text);
      correctAnswer = data.text;
      break;
    }
  }

  return { correct: result.correct, correctAnswer, note: formatNote(result) };
}

/** How a given answer is stored in ReviewItem.lastWrongAnswer and shown back. */
export function answerToText(answer: GivenAnswer): string {
  return Array.isArray(answer) ? answer.join(" ") : answer;
}
