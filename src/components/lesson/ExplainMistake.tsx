"use client";

import { useEffect, useState } from "react";
import type { ExplainResponse } from "@/lib/api-types";
import { postJson } from "@/lib/client-api";
import { secondaryButton } from "../styles";

export type ExplainRequest = { exerciseId: string; answer: string | string[] };

type State =
  | { name: "idle" }
  | { name: "loading" }
  | { name: "done"; explanation: string }
  | { name: "unavailable" }
  | { name: "limit"; message: string };

const UNAVAILABLE = "Couldn't get an explanation right now.";

// "Explain my mistake" (DECISIONS.md §11). Nothing is sent until it's tapped.
// The server asks Gemini; this only shows the result. Every failure ends in a
// calm note, and Continue keeps working whatever happens here.
//
// `onSettled` runs once the explanation or a message shows. The sheet uses it
// to move focus back to Continue: the tapped button is replaced by the card,
// and without it focus would drop to the page and Enter would stop continuing.
export function ExplainMistake({ request, onSettled }: { request: ExplainRequest; onSettled?: () => void }) {
  const [state, setState] = useState<State>({ name: "idle" });

  useEffect(() => {
    if (state.name === "done" || state.name === "limit" || state.name === "unavailable") onSettled?.();
  }, [state, onSettled]);

  async function explain() {
    if (state.name === "loading") return;
    setState({ name: "loading" });
    const response = await postJson<ExplainResponse>("/api/ai/explain", request);
    if (response.ok) setState({ name: "done", explanation: response.data.explanation });
    else if (response.error.code === "AI_LIMIT") setState({ name: "limit", message: response.error.error });
    else setState({ name: "unavailable" });
  }

  const loading = state.name === "loading";

  return (
    <div className="mt-4">
      <div aria-live="polite">
        {state.name === "done" && (
          <div className="rounded-2xl bg-white p-4">
            <p className="font-display text-sm font-extrabold uppercase tracking-wide text-stone-600">Why it&apos;s wrong</p>
            <p className="mt-2 text-base text-stone-800">{state.explanation}</p>
          </div>
        )}
        {(state.name === "unavailable" || state.name === "limit") && (
          <p className="rounded-2xl bg-white px-4 py-4 text-base text-stone-700">
            {state.name === "limit" ? state.message : UNAVAILABLE}
          </p>
        )}
      </div>

      {(state.name === "idle" || state.name === "loading" || state.name === "unavailable") && (
        // aria-disabled, not disabled, so the label stays readable while it waits.
        <button
          type="button"
          onClick={explain}
          aria-disabled={loading}
          aria-busy={loading}
          className={`${secondaryButton} w-full gap-2 ${state.name === "unavailable" ? "mt-4" : ""} ${loading ? "cursor-wait" : ""}`}
        >
          {loading ? <Spinner /> : <Sparkle />}
          {loading ? "Explaining…" : state.name === "unavailable" ? "Try again" : "Explain my mistake"}
        </button>
      )}
    </div>
  );
}

function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5 shrink-0 text-wine-600">
      <path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2L12 19.5l-2.2-6.3L3.5 11l6.3-2.2z" />
      <path d="M19 15.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5 shrink-0 text-stone-600 motion-safe:animate-spin">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
