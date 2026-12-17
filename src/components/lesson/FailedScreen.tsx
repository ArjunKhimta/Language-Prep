"use client";

import { useEffect, useState } from "react";
import { formatWait } from "@/lib/client-api";
import { OUT_OF_HEARTS_WORD } from "@/lib/feedback-words";
import { MAX_HEARTS } from "@/lib/game/hearts";
import { primaryButton } from "../styles";
import { HeartIcon } from "./TopBar";

// The lesson ended at zero hearts (DECISIONS.md §8): no XP, not completed, and
// no new lessons until a heart refills. M5 adds a link to review practice,
// which earns hearts back.
export function FailedScreen({ nextHeartAt, onBack }: { nextHeartAt: string | null; onBack: () => void }) {
  const now = useNow(30_000);
  const wait = nextHeartAt ? formatWait(nextHeartAt, now) : null;

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-8 text-center">
      <div className="flex justify-center gap-1.5" role="img" aria-label={`0 of ${MAX_HEARTS} hearts left`}>
        {Array.from({ length: MAX_HEARTS }, (_, i) => (
          // The empty hearts wobble in one after another.
          <span key={i} className="anim-wobble inline-block" style={{ animationDelay: `${i * 90}ms` }}>
            <HeartIcon className="size-9 text-stone-300" />
          </span>
        ))}
      </div>
      <h1 className="mt-5 text-3xl font-black text-wine-700" lang="de">
        {OUT_OF_HEARTS_WORD.de}
      </h1>
      <p className="text-stone-500">{OUT_OF_HEARTS_WORD.en}</p>
      <p className="mt-3 text-stone-600">
        This lesson has ended, so it doesn&apos;t count and earns no XP. Your mistakes are saved for review.
      </p>
      <div className="mt-6 rounded-2xl border-2 border-wine-200 bg-wine-50 p-4">
        <p className="text-sm text-wine-800">A heart comes back every 4 hours.</p>
        {wait && (
          <p className="mt-1 font-display text-xl font-extrabold text-wine-900" aria-live="polite">
            {wait === "now" ? "Your next heart is ready." : `Next heart ${wait}`}
          </p>
        )}
      </div>
      <button type="button" onClick={onBack} className={`${primaryButton} mt-8`} autoFocus>
        Back to path
      </button>
    </div>
  );
}

/** The current time, updated every `intervalMs` while the screen is open. */
function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
