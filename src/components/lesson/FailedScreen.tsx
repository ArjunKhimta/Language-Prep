"use client";

import { useEffect, useState } from "react";
import { formatWait } from "@/lib/client-api";
import { OUT_OF_HEARTS_WORD } from "@/lib/feedback-words";
import { MAX_HEARTS } from "@/lib/game/hearts";
import { PaperShapes } from "../decor/PaperShapes";
import { primaryButton, secondaryButton } from "../styles";
import { useFocusOnMount } from "../useFocusOnMount";
import { HeartIcon } from "./TopBar";

type Props = { nextHeartAt: string | null; onReview: () => void; onBack: () => void };

// The lesson ended at zero hearts (DECISIONS.md §8): no XP, not completed, and
// no new lessons until a heart refills. The main button goes straight to review
// practice, which earns hearts back. There is always something to review here:
// the wrong answer that cost the last heart has just gone in, due now.
export function FailedScreen({ nextHeartAt, onReview, onBack }: Props) {
  const reviewRef = useFocusOnMount<HTMLButtonElement>();
  const now = useNow(30_000);
  const wait = nextHeartAt ? formatWait(nextHeartAt, now) : null;

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-clip">
      <PaperShapes placement="empty" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 sm:px-6 pt-16 pb-10 text-center">
        <div className="flex justify-center gap-2" role="img" aria-label={`0 of ${MAX_HEARTS} hearts left`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            // The empty hearts wobble in one after another.
            <span key={i} className="anim-wobble inline-block" style={{ animationDelay: `${i * 90}ms` }}>
              <HeartIcon className="size-9 text-stone-300" />
            </span>
          ))}
        </div>
        <h1 className="mt-6 text-3xl font-black text-wine-700" lang="de">
          {OUT_OF_HEARTS_WORD.de}
        </h1>
        <p className="mt-2 text-stone-600">{OUT_OF_HEARTS_WORD.en}</p>
        <p className="mt-4 text-stone-600">
          This lesson has ended, so it doesn&apos;t count and earns no XP. Your mistakes are saved for review.
        </p>
        <div className="mt-8 rounded-[1.75rem] bg-wine-50 p-6">
          <p className="text-base text-wine-800">A heart comes back every 4 hours.</p>
          {wait && (
            <p className="mt-2 font-display text-xl font-extrabold text-wine-900" aria-live="polite">
              {wait === "now" ? "Your next heart is ready." : `Next heart ${wait}`}
            </p>
          )}
        </div>
        <button type="button" onClick={onReview} ref={reviewRef} className={`${primaryButton} mt-8`}>
          Review to earn hearts
        </button>
        <p className="mt-2 text-base text-stone-600">Each right answer in review gives back a heart.</p>
        <button type="button" onClick={onBack} className={`${secondaryButton} mt-4 w-full`}>
          Back to path
        </button>
      </div>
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
