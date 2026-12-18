"use client";

import type { CompleteResponse } from "@/lib/api-types";
import { LESSON_DONE_WORD, PERFECT_LESSON_WORD } from "@/lib/feedback-words";
import { GoalBar } from "../hud/GoalBar";
import { BoltIcon, FlameIcon } from "../hud/icons";
import { Highlight } from "../Highlight";
import { PaperShapes } from "../decor/PaperShapes";
import { card, primaryButton } from "../styles";
import { useCountUp } from "../useCountUp";
import { useFocusOnMount } from "../useFocusOnMount";

// Timings for the staggered reveal (ms). With reduced motion the numbers show
// at once and nothing moves (useCountUp and globals.css).
const XP_DELAY = 300;
const ACCURACY_DELAY = 700;
const GOAL_DELAY = 1500;

export function ResultsScreen({ results, onContinue }: { results: CompleteResponse; onContinue: () => void }) {
  const percent = Math.round(results.accuracy * 100);
  const { streak, dailyGoal: goal } = results;
  // Where the bar was before this lesson, so it can fill up to today's total.
  const goalBefore = Math.min(100, Math.floor((Math.max(0, goal.todayXp - results.xpEarned) / goal.goal) * 100));
  const perfect = results.xp.perfectBonus > 0;
  const headline = perfect ? PERFECT_LESSON_WORD : LESSON_DONE_WORD;

  const continueRef = useFocusOnMount<HTMLButtonElement>();
  const shownXp = useCountUp(results.xpEarned, 1000, XP_DELAY);
  const shownPercent = useCountUp(percent, 900, ACCURACY_DELAY);

  const rows = [
    { label: "Correct answers", xp: results.xp.correct },
    { label: "Lesson complete", xp: results.xp.completion },
    ...(perfect ? [{ label: "Perfect lesson", xp: results.xp.perfectBonus }] : []),
  ];

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-clip">
      <PaperShapes placement="celebrate" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 sm:px-6 pt-16 pb-10 text-center">
        <p className="font-display text-sm font-extrabold uppercase tracking-wider text-wine-600">Lesson complete</p>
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
              <span className="sr-only">{results.xpEarned} XP</span>
            </p>
          </div>
          <div className={`anim-rise-in ${card} p-6`} style={{ animationDelay: "250ms" }}>
            <p className="font-display text-sm font-extrabold text-stone-600">Accuracy</p>
            <p className="mt-2 font-display text-4xl font-black text-stone-800 tabular-nums">
              <span aria-hidden="true">{shownPercent}%</span>
              <span className="sr-only">{percent}%</span>
            </p>
          </div>
        </div>

        <p className="mt-4 text-stone-600">
          {results.correctCount} of {results.totalCount - results.skippedCount} correct
          {results.skippedCount > 0 && ` · ${results.skippedCount} skipped`}
        </p>
        {results.correctCount === results.totalCount - results.skippedCount && results.xp.hintsUsed > 0 && (
          <p className="mt-2 text-stone-600">Perfect bonus skipped: you used a hint.</p>
        )}

        <dl
          className={`anim-rise-in mt-6 divide-y divide-stone-100 ${card} text-left`}
          style={{ animationDelay: "500ms" }}
        >
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between px-6 py-4">
              <dt className="text-stone-600">{row.label}</dt>
              <dd className="font-display font-extrabold text-wine-700">+{row.xp} XP</dd>
            </div>
          ))}
        </dl>

        <div
          className={`anim-rise-in mt-4 flex items-center gap-4 ${card} p-6 text-left`}
          style={{ animationDelay: "800ms" }}
        >
          <span className={`inline-block shrink-0 ${streak.extendedToday ? "anim-flicker" : ""}`} style={{ animationDelay: "1100ms" }}>
            <FlameIcon className="size-9 text-wine-600" />
          </span>
          <p>
            <span className="block font-display text-lg font-extrabold">
              {streak.current}-day streak{streak.extendedToday && streak.current > 1 ? "!" : ""}
            </span>
            <span className="block text-base text-stone-600">
              {streak.extendedToday
                ? streak.current === 1
                  ? "Streak started. Come back tomorrow to keep it going."
                  : "Streak extended. See you tomorrow."
                : "Today already counts for your streak."}
            </span>
          </p>
        </div>

        <div
          className={`anim-rise-in mt-4 ${card} p-6 text-left ${goal.met ? "bg-green-50! ring-2 ring-green-200" : ""}`}
          style={{ animationDelay: "1100ms" }}
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <p className="font-display text-lg font-extrabold">
              {goal.justMet ? "Daily goal reached!" : goal.met ? "Daily goal met" : "Daily goal"}
            </p>
            <p className="text-base font-bold text-stone-700">
              {goal.todayXp} / {goal.goal} XP
            </p>
          </div>
          <GoalBar percent={goal.percent} met={goal.met} fromPercent={goalBefore} delayMs={GOAL_DELAY} label="Daily goal progress" />
          {!goal.met && <p className="mt-4 text-base text-stone-600">{goal.goal - goal.todayXp} XP to go today.</p>}
        </div>

        <button type="button" onClick={onContinue} ref={continueRef} className={`${primaryButton} mt-8`}>
          Continue
        </button>
      </div>
    </div>
  );
}
