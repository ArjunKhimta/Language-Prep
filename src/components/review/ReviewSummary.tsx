"use client";

import { LESSON_DONE_WORD, PERFECT_LESSON_WORD } from "@/lib/feedback-words";
import { BoltIcon } from "../hud/icons";
import { HeartIcon } from "../lesson/TopBar";
import { Highlight } from "../Highlight";
import { PaperShapes } from "../decor/PaperShapes";
import { card, primaryButton, secondaryButton } from "../styles";
import { useCountUp } from "../useCountUp";
import { useFocusOnMount } from "../useFocusOnMount";

export type ReviewStats = { answered: number; correct: number; xp: number; heartsGained: number; cleared: number };

type Props = {
  stats: ReviewStats;
  /** Items still due after this session: more than fitted in it, or ones it ended on wrong. */
  moreDue: number;
  onAgain: () => void;
  onDone: () => void;
};

export function ReviewSummary({ stats, moreDue, onAgain, onDone }: Props) {
  const allRight = stats.answered > 0 && stats.correct === stats.answered;
  const headline = allRight ? PERFECT_LESSON_WORD : LESSON_DONE_WORD;
  const mainRef = useFocusOnMount<HTMLButtonElement>();
  const shownXp = useCountUp(stats.xp, 900, 300);
  const shownHearts = useCountUp(stats.heartsGained, 700, 600);

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-clip">
      <PaperShapes placement="celebrate" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 sm:px-6 pt-16 pb-10 text-center">
        <p className="font-display text-sm font-extrabold uppercase tracking-wider text-wine-600">Review done</p>
        <h1 className="anim-pop mt-4 text-4xl font-black text-wine-700 sm:text-5xl" lang="de">
          <Highlight>{headline.de}</Highlight>
        </h1>
        <p className="mt-2 text-stone-600">{headline.en}</p>

        <div className="mt-10 grid grid-cols-2 gap-4">
          <div className="anim-rise-in rounded-[1.75rem] bg-wine-50 p-6" style={{ animationDelay: "100ms" }}>
            <p className="flex items-center justify-center gap-1 font-display text-sm font-extrabold text-wine-700">
              <BoltIcon className="size-4 text-wine-600" /> XP earned
            </p>
            <p className="mt-2 font-display text-4xl font-black text-wine-700 tabular-nums">
              <span aria-hidden="true">+{shownXp}</span>
              <span className="sr-only">{stats.xp} XP</span>
            </p>
          </div>
          <div className={`anim-rise-in ${card} p-6`} style={{ animationDelay: "250ms" }}>
            <p className="flex items-center justify-center gap-1 font-display text-sm font-extrabold text-stone-600">
              <HeartIcon className="size-4 text-wine-600" /> Hearts back
            </p>
            <p className="mt-2 font-display text-4xl font-black text-wine-700 tabular-nums">
              <span aria-hidden="true">+{shownHearts}</span>
              <span className="sr-only">{stats.heartsGained} hearts</span>
            </p>
          </div>
        </div>

        <p className="mt-4 text-stone-600">
          {stats.correct} of {stats.answered} right
          {stats.cleared > 0 && ` · ${stats.cleared} cleared from your queue`}
        </p>
        {stats.heartsGained === 0 && stats.correct > 0 && (
          <p className="mt-2 text-base text-stone-600">Your hearts were already full, so none were added.</p>
        )}

        {moreDue > 0 ? (
          <>
            <button type="button" onClick={onAgain} ref={mainRef} className={`${primaryButton} mt-8`}>
              Practise again ({moreDue} left)
            </button>
            <button type="button" onClick={onDone} className={`${secondaryButton} mt-4 w-full`}>
              Back to path
            </button>
          </>
        ) : (
          <button type="button" onClick={onDone} ref={mainRef} className={`${primaryButton} mt-8`}>
            Back to path
          </button>
        )}
      </div>
    </div>
  );
}
