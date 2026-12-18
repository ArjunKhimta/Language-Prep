"use client";

import { tile } from "../styles";

type Props = {
  options: string[];
  value: string | null;
  onChange: (value: string) => void;
  disabled: boolean;
  labelledBy: string;
  /** After checking: the right option. The pick is marked red if wrong, and the right option green. */
  correctAnswer?: string | null;
};

export function MultipleChoice({ options, value, onChange, disabled, labelledBy, correctAnswer }: Props) {
  const revealed = correctAnswer != null;

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-4 sm:grid-cols-2">
      {options.map((option) => {
        const selected = option === value;
        const isRight = revealed && option === correctAnswer;
        const isWrongPick = revealed && selected && !isRight;

        // Each state sets its own edge colour for the chunky .btn-3d look.
        const look = isRight
          ? "border-green-500 bg-green-50 text-green-900 [--btn-edge:var(--color-green-500)]"
          : isWrongPick
            ? "border-red-500 bg-red-50 text-red-900 [--btn-edge:var(--color-red-500)]"
            : revealed
              ? "border-stone-200 bg-white text-stone-500 [--btn-edge:var(--color-stone-200)]"
              : selected
                ? "border-gold-500 bg-gold-50 text-stone-900 [--btn-edge:var(--color-gold-600)]"
                : "border-stone-200 bg-white hover:border-stone-300 [--btn-edge:var(--color-stone-200)]";

        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={`${tile} flex min-h-14 items-center justify-between gap-4 px-4 py-4 text-left text-lg font-semibold ${look}`}
          >
            <span>{option}</span>
            {isRight && (
              <span className="shrink-0 text-green-600">
                <Mark kind="right" />
                <span className="sr-only">(correct answer)</span>
              </span>
            )}
            {isWrongPick && (
              <span className="shrink-0 text-red-600">
                <Mark kind="wrong" />
                <span className="sr-only">(your answer, wrong)</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Mark({ kind }: { kind: "right" | "wrong" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-6">
      {kind === "right" ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6 6l12 12M18 6L6 18" />}
    </svg>
  );
}
