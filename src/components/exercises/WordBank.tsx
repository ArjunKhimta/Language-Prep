"use client";

type Props = {
  words: string[];
  /** Positions in `words` of the chosen words, in answer order. Positions, so a repeated word works. */
  value: number[];
  onChange: (value: number[]) => void;
  disabled: boolean;
};

const chip =
  "min-h-12 rounded-xl border-2 border-b-4 px-4 text-lg font-medium transition disabled:cursor-default";

export function WordBank({ words, value, onChange, disabled }: Props) {
  const chosen = new Set(value);

  return (
    <div className="space-y-6">
      <div
        className="flex min-h-28 flex-wrap content-start gap-2 border-b-2 border-slate-200 pb-3"
        aria-label="Your answer"
        aria-live="polite"
      >
        {value.length === 0 && <p className="self-center text-slate-400">Tap the words below in order.</p>}
        {value.map((wordIndex, position) => (
          <button
            key={`${wordIndex}`}
            type="button"
            disabled={disabled}
            onClick={() => onChange(value.filter((_, i) => i !== position))}
            className={`${chip} border-slate-300 bg-white`}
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
            <span key={index} className={`${chip} border-slate-200 bg-slate-200 text-transparent`} aria-hidden="true">
              {word}
            </span>
          ) : (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onChange([...value, index])}
              className={`${chip} border-slate-300 bg-white active:bg-slate-100`}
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
