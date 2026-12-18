"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ReviewListResponse } from "@/lib/api-types";
import { getJson } from "@/lib/client-api";
import { primaryButton } from "../styles";
import { ReviewPlayer } from "./ReviewPlayer";

type State =
  | { name: "idle"; error?: string }
  | { name: "starting" }
  | { name: "empty" }
  | { name: "playing"; start: ReviewListResponse; session: number };

/**
 * The Start button on the review page. Items are fetched when it's tapped,
 * so a page kept alive in the background never replays an old session.
 */
export function ReviewStart({ dueCount }: { dueCount: number }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ name: "idle" });

  async function start(session: number) {
    setState({ name: "starting" });
    const response = await getJson<ReviewListResponse>("/api/review");
    if (!response.ok) {
      setState({ name: "idle", error: response.error.error });
    } else if (response.data.items.length === 0) {
      setState({ name: "empty" });
      router.refresh();
    } else {
      setState({ name: "playing", start: response.data, session });
    }
  }

  function exit() {
    // Reset here (Next.js keeps visited pages alive), then show fresh numbers.
    setState({ name: "idle" });
    router.push("/learn");
    router.refresh();
  }

  if (state.name === "empty") {
    // The page refreshes into its "All caught up" state (start() calls router.refresh()).
    return <p className="mt-6 rounded-2xl bg-stone-100 px-4 py-4 text-stone-700">All caught up! Nothing is due right now.</p>;
  }

  return (
    <>
      {state.name === "idle" && state.error && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
          {state.error}
        </p>
      )}
      <button type="button" onClick={() => start(1)} disabled={state.name !== "idle"} className={`${primaryButton} mt-6`}>
        {state.name === "starting" ? "Loading…" : `Start review (${dueCount})`}
      </button>
      {state.name === "playing" && (
        <ReviewPlayer
          key={state.session}
          start={state.start}
          onExit={exit}
          onAgain={() => start(state.session + 1)}
        />
      )}
    </>
  );
}
