"use client";

import { useEffect, useRef } from "react";
import type { AnswerResponse } from "@/lib/api-types";

type Props = {
  result: AnswerResponse;
  /** Label of the button: "Continue", or "See results" on the last exercise. */
  continueLabel: string;
};

// Shown in place of the Check button after each answer. The Continue button
// submits the lesson form, so Enter also moves on.
export function FeedbackSheet({ result, continueLabel }: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  const good = result.correct;
  return (
    <div
      role="status"
      aria-live="assertive"
      className={`border-t-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 ${
        good ? "border-emerald-200 bg-emerald-50" : "border-rose-200 bg-rose-50"
      }`}
    >
      <div className="mx-auto w-full max-w-2xl">
        <p className={`text-xl font-bold ${good ? "text-emerald-700" : "text-rose-700"}`}>
          {good ? "Correct!" : "Not quite"}
        </p>

        {!good && (
          <p className="mt-2 text-rose-900">
            <span className="block text-sm font-semibold uppercase tracking-wide">Correct answer</span>
            <span className="text-lg" lang="de">
              {result.correctAnswer}
            </span>
          </p>
        )}

        {result.note && <p className="mt-2 text-emerald-900">{result.note}</p>}

        {/* M6 adds the "Why?" button here. */}

        <button
          ref={buttonRef}
          type="submit"
          className={`mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl px-5 text-base font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 ${
            good ? "bg-emerald-600 hover:bg-emerald-700 focus-visible:outline-emerald-600" : "bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600"
          }`}
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
}
