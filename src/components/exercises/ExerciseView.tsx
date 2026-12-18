"use client";

import type { ClientExercise } from "@/lib/exercises";
import { FillBlank } from "./FillBlank";
import { Listening } from "./Listening";
import { MultipleChoice } from "./MultipleChoice";
import { Speaking } from "./Speaking";
import { WordBank } from "./WordBank";

// Shared by the lesson and review players.
export type ExerciseViewProps = {
  exercise: ClientExercise;
  text: string;
  onText: (value: string) => void;
  words: number[];
  onWords: (value: number[]) => void;
  disabled: boolean;
  promptId: string;
  /** Set after checking, so the exercise can show the right answer in place. */
  correctAnswer: string | null;
  /** "Can't speak now" on a speaking exercise. */
  onSkip: () => void;
};

/** Picks the component for the exercise type. Each one renders only from its own data. */
export function ExerciseView({ exercise, text, onText, words, onWords, disabled, promptId, correctAnswer, onSkip }: ExerciseViewProps) {
  switch (exercise.type) {
    case "MULTIPLE_CHOICE":
      return (
        <MultipleChoice
          options={exercise.data.options}
          value={text || null}
          onChange={onText}
          disabled={disabled}
          labelledBy={promptId}
          correctAnswer={correctAnswer}
        />
      );
    case "WORD_BANK":
      return <WordBank words={exercise.data.words} value={words} onChange={onWords} disabled={disabled} />;
    case "FILL_BLANK":
      return (
        <FillBlank sentence={exercise.data.sentence} value={text} onChange={onText} disabled={disabled} labelledBy={promptId} />
      );
    case "LISTENING":
      return <Listening text={exercise.data.text} value={text} onChange={onText} disabled={disabled} labelledBy={promptId} />;
    case "SPEAKING":
      return (
        <Speaking
          text={exercise.data.text}
          translation={exercise.data.translation}
          value={text}
          onChange={onText}
          onSkip={onSkip}
          disabled={disabled}
          labelledBy={promptId}
        />
      );
  }
}
