"use client";

import { useState } from "react";
import type { HintResponse } from "@/lib/api-types";
import { postJson } from "@/lib/client-api";
import { tile } from "../styles";

type Props = {
  attemptId: string;
  exerciseId: string;
  /** The hint already shown for this exercise, if any. */
  hint: string | null;
  onHint: (hint: string) => void;
  disabled: boolean;
};

// A hint for fill in the blank and word bank (DECISIONS.md §8): the first
// letter or the first word, from the server. Using one cancels the lesson's
// +5 perfect bonus, which the button says up front.
export function HintButton({ attemptId, exerciseId, hint, onHint, disabled }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  async function ask() {
    if (state === "loading") return;
    setState("loading");
    const response = await postJson<HintResponse>(`/api/attempts/${attemptId}/hint`, { exerciseId });
    if (response.ok) {
      setState("idle");
      onHint(response.data.hint);
    } else {
      setState("error");
    }
  }

  if (hint) {
    return (
      <p role="status" className="mt-6 flex items-center gap-2 rounded-2xl bg-stone-100 px-4 py-4 text-base text-stone-800">
        <BulbIcon className="size-5 shrink-0 text-wine-600" />
        <span>
          <span className="sr-only">Hint: </span>
          {hint}
        </span>
      </p>
    );
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        onClick={ask}
        disabled={disabled}
        aria-disabled={state === "loading"}
        aria-describedby={`hint-cost-${exerciseId}`}
        className={`${tile} inline-flex min-h-12 items-center gap-2 border-stone-200 bg-white px-4 font-display text-base font-extrabold text-stone-800 [--btn-edge:var(--color-stone-300)] disabled:opacity-50`}
      >
        <BulbIcon className="size-5 text-wine-600" />
        {state === "loading" ? "Getting a hint…" : state === "error" ? "Try the hint again" : "Hint"}
      </button>
      <span id={`hint-cost-${exerciseId}`} className="text-sm text-stone-600">
        {state === "error" ? "Couldn't get a hint just now." : "Using a hint means no perfect bonus"}
      </span>
    </div>
  );
}

export function BulbIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" />
    </svg>
  );
}
