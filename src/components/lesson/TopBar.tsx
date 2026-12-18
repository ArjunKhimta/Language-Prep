"use client";

type Props = {
  answered: number;
  total: number;
  hearts: number;
  /** How many hearts have been lost so far. Each change replays the wobble. */
  heartLosses: number;
  /** How many hearts have been won back (review). Each change replays the pop. */
  heartGains?: number;
  quitLabel?: string;
  onQuit: () => void;
};

export function TopBar({ answered, total, hearts, heartLosses, heartGains = 0, quitLabel = "Quit lesson", onQuit }: Props) {
  const percent = total > 0 ? Math.round((answered / total) * 100) : 0;
  // Lessons only lose hearts and review only gains them, so one count is ever above 0.
  const lastChange = heartLosses > 0 ? "lost" : heartGains > 0 ? "gained" : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl items-center gap-4 px-4 pt-4">
      <button
        type="button"
        onClick={onQuit}
        className="flex size-12 shrink-0 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 hover:text-wine-700 focus-visible:outline-3 focus-visible:outline-wine-600"
        aria-label={quitLabel}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden="true" className="size-6">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div
        role="progressbar"
        aria-label="Lesson progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={answered}
        aria-valuetext={`${answered} of ${total} exercises answered`}
        className="h-5 flex-1 overflow-hidden rounded-full bg-stone-200/80"
      >
        <div
          className="relative h-full overflow-hidden rounded-full bg-wine-500 transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        >
          {/* A highlight along the top, and a shine that sweeps across on each step. */}
          <span className="absolute inset-x-2 top-1 h-1.5 rounded-full bg-white/40" aria-hidden="true" />
          {answered > 0 && (
            <span
              key={answered}
              className="anim-shine absolute inset-y-0 left-0 w-1/3 -translate-x-full bg-gradient-to-r from-transparent via-white/60 to-transparent"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <div className="relative flex shrink-0 items-center gap-1 font-display text-xl font-black text-wine-600" aria-label={`${hearts} hearts left`}>
        {/* Keyed on the counts: a new key remounts it, which replays the wobble or the pop. */}
        <span
          key={`${heartLosses}-${heartGains}`}
          className={`inline-block ${lastChange === "lost" ? "anim-wobble" : lastChange === "gained" ? "anim-pop" : ""}`}
        >
          <HeartIcon className={`size-7 ${hearts > 0 ? "" : "text-stone-300"}`} />
        </span>
        <span aria-hidden="true">{hearts}</span>
        {lastChange && (
          <span
            key={`float-${heartLosses}-${heartGains}`}
            className={`anim-float-up pointer-events-none absolute -top-3 right-0 text-base font-black opacity-0 ${
              lastChange === "lost" ? "text-red-600" : "text-green-600"
            }`}
            aria-hidden="true"
          >
            {lastChange === "lost" ? "−1" : "+1"}
          </span>
        )}
      </div>
    </div>
  );
}

export function HeartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
    </svg>
  );
}
