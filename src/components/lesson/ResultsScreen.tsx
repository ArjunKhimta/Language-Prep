"use client";

import type { CompleteResponse } from "@/lib/api-types";
import { primaryButton } from "../styles";

export function ResultsScreen({ results, onContinue }: { results: CompleteResponse; onContinue: () => void }) {
  const percent = Math.round(results.accuracy * 100);
  const rows = [
    { label: "Correct answers", xp: results.xp.correct },
    { label: "Lesson complete", xp: results.xp.completion },
    ...(results.xp.perfectBonus > 0 ? [{ label: "Perfect lesson", xp: results.xp.perfectBonus }] : []),
  ];

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-8 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-teal-700">Lesson complete</p>
      <h1 className="mt-2 text-3xl font-bold">{results.xp.perfectBonus > 0 ? "Perfect!" : "Well done!"}</h1>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="text-sm font-semibold text-amber-800">XP earned</p>
          <p className="mt-1 text-3xl font-bold text-amber-600">+{results.xpEarned}</p>
        </div>
        <div className="rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-200">
          <p className="text-sm font-semibold text-teal-800">Accuracy</p>
          <p className="mt-1 text-3xl font-bold text-teal-700">{percent}%</p>
        </div>
      </div>

      <p className="mt-3 text-slate-600">
        {results.correctCount} of {results.totalCount} correct
      </p>

      <dl className="mt-6 divide-y divide-slate-200 rounded-2xl bg-white text-left ring-1 ring-slate-200">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between px-4 py-3">
            <dt className="text-slate-600">{row.label}</dt>
            <dd className="font-semibold">+{row.xp} XP</dd>
          </div>
        ))}
      </dl>

      <button type="button" onClick={onContinue} className={`${primaryButton} mt-8`} autoFocus>
        Continue
      </button>
    </div>
  );
}
