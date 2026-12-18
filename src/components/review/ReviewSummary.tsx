"use client";

import { LESSON_DONE_WORD, PERFECT_LESSON_WORD } from "@/lib/feedback-words";
import { BoltIcon } from "../hud/icons";
import { HeartIcon } from "../lesson/TopBar";
import { primaryButton, secondaryButton } from "../styles";
import { useCountUp } from "../useCountUp";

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
  const shownXp = useCountUp(stats.xp, 900, 300);
  const shownHearts = useCountUp(stats.heartsGained, 700, 600);

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-8 text-center">
      <p className="font-display text-sm font-extrabold uppercase tracking-wider text-wine-600">Review done</p>
      <h1 className="anim-pop mt-2 text-4xl font-black text-wine-700" lang="de">
        {headline.de}
      </h1>
      <p className="text-stone-500">{headline.en}</p>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="anim-rise-in rounded-2xl border-2 border-gold-300 bg-gold-50 p-4" style={{ animationDelay: "100ms" }}>
          <p className="flex items-center justify-center gap-1 font-display text-sm font-extrabold text-gold-800">
            <BoltIcon className="size-4 text-gold-600" /> XP earned
          </p>
          <p className="mt-1 font-display text-4xl font-black text-gold-700 tabular-nums">
            <span aria-hidden="true">+{shownXp}</span>
            <span className="sr-only">{stats.xp} XP</span>
          </p>
        </div>
        <div className="anim-rise-in rounded-2xl border-2 border-stone-200 bg-white p-4" style={{ animationDelay: "250ms" }}>
          <p className="flex items-center justify-center gap-1 font-display text-sm font-extrabold text-stone-600">
            <HeartIcon className="size-4 text-wine-600" /> Hearts back
          </p>
          <p className="mt-1 font-display text-4xl font-black text-wine-700 tabular-nums">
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
        <p className="mt-1 text-sm text-stone-500">Your hearts were already full, so none were added.</p>
      )}

      {moreDue > 0 ? (
        <>
          <button type="button" onClick={onAgain} className={`${primaryButton} mt-8`} autoFocus>
            Practise again ({moreDue} left)
          </button>
          <button type="button" onClick={onDone} className={`${secondaryButton} mt-3 w-full`}>
            Back to path
          </button>
        </>
      ) : (
        <button type="button" onClick={onDone} className={`${primaryButton} mt-8`} autoFocus>
          Back to path
        </button>
      )}
    </div>
  );
}
