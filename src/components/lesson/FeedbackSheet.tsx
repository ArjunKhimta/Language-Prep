"use client";

import { useCallback, useEffect, useRef } from "react";
import type { AnswerResponse } from "@/lib/api-types";
import { feedbackWord } from "@/lib/feedback-words";
import { correctButton, wrongButton } from "../styles";
import { ExplainMistake, type ExplainRequest } from "./ExplainMistake";

type Props = {
  result: Pick<AnswerResponse, "correct" | "correctAnswer" | "note"> & { answeredCount: number };
  /** An extra line under the answer, e.g. review's "+1 XP · +1 heart". */
  extra?: React.ReactNode;
  /** Label of the button: "Continue", or "See results" on the last exercise. */
  continueLabel: string;
  /** The exercise and the learner's answer, for "Explain my mistake" after a wrong answer. */
  explain?: ExplainRequest;
};

// Slides up in place of the Check button after each answer, with a German
// word (Super!, Fast perfekt!, Leider nicht) and its English gloss. The
// Continue button submits the lesson form, so Enter also moves on.
export function FeedbackSheet({ result, extra, continueLabel, explain }: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  const focusContinue = useCallback(() => buttonRef.current?.focus(), []);
  useEffect(focusContinue, [focusContinue]);

  const good = result.correct;
  const word = feedbackWord(result, result.answeredCount - 1);

  return (
    <div
      role="status"
      aria-live="assertive"
      className={`anim-slide-up max-h-[80dvh] overflow-y-auto border-t-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 ${
        good ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
      }`}
    >
      <div className="mx-auto w-full max-w-2xl">
        <p className="flex items-center gap-4">
          <span
            className={`flex size-10 shrink-0 items-center justify-center rounded-full text-white ${good ? "bg-green-600" : "bg-red-600"}`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="size-6">
              {good ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6L6 18" />}
            </svg>
          </span>
          <span>
            <span lang="de" className={`block font-display text-2xl font-black ${good ? "text-green-700" : "text-red-700"}`}>
              {word.de}
            </span>
            <span className={`block text-sm ${good ? "text-green-800" : "text-red-800"}`}>
              {word.en}
              <span className="sr-only">{good ? " Your answer is correct." : " Your answer is wrong."}</span>
            </span>
          </span>
        </p>

        {!good && (
          <p className="mt-4 text-red-900">
            <span className="block font-display text-sm font-extrabold uppercase tracking-wide">Correct answer</span>
            <span className="text-lg" lang="de">
              {result.correctAnswer}
            </span>
          </p>
        )}

        {result.note && <p className="mt-4 text-green-900">{result.note}</p>}

        {extra}

        {!good && explain && <ExplainMistake request={explain} onSettled={focusContinue} />}

        <button ref={buttonRef} type="submit" className={`${good ? correctButton : wrongButton} mt-4`}>
          {continueLabel}
        </button>
      </div>
    </div>
  );
}
