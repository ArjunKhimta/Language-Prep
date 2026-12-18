"use client";

import { tile } from "../styles";

type Props = {
  words: string[];
  /** Positions in `words` of the chosen words, in answer order. Positions, so a repeated word works. */
  value: number[];
  onChange: (value: number[]) => void;
  disabled: boolean;
};

const size = "min-h-12 px-4 text-lg font-semibold";
const chip = `${tile} ${size} border-stone-200 bg-white [--btn-edge:var(--color-stone-200)] hover:border-stone-300`;

export function WordBank({ words, value, onChange, disabled }: Props) {
  const chosen = new Set(value);

  return (
    <div className="space-y-6">
      <div
        className="flex min-h-28 flex-wrap content-start gap-2 border-b-2 border-stone-200 pb-4"
        aria-label="Your answer"
        aria-live="polite"
      >
        {value.length === 0 && <p className="self-center text-stone-600">Tap the words below in order.</p>}
        {value.map((wordIndex, position) => (
          // A newly placed word mounts here, so it plays its pop once.
          <button
            key={`${wordIndex}`}
            type="button"
            disabled={disabled}
            onClick={() => onChange(value.filter((_, i) => i !== position))}
            className={`${chip} anim-tile-in`}
            aria-label={`${words[wordIndex]}, tap to remove`}
            lang="de"
          >
            {words[wordIndex]}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2" aria-label="Word bank">
        {words.map((word, index) =>
          chosen.has(index) ? (
            // Keep the space, so the other words don't jump around.
            <span
              key={index}
              className={`${size} inline-flex items-center rounded-2xl border-2 border-stone-200 bg-stone-200 text-transparent`}
              aria-hidden="true"
            >
              {word}
            </span>
          ) : (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onChange([...value, index])}
              className={chip}
              lang="de"
            >
              {word}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
