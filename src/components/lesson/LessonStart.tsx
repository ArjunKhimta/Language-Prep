"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StartAttemptResponse } from "@/lib/api-types";
import { formatWait, postJson } from "@/lib/client-api";
import { primaryButton } from "../styles";
import { LessonPlayer } from "./LessonPlayer";

type State =
  | { name: "idle"; error?: string }
  | { name: "starting" }
  | { name: "playing"; start: StartAttemptResponse };

/**
 * The Start button on the lesson page. An attempt is only created when it's
 * tapped, never on page load, so prefetching or a reload can't start a lesson.
 */
export function LessonStart({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ name: "idle" });

  async function start() {
    setState({ name: "starting" });
    const response = await postJson<StartAttemptResponse>(`/api/lessons/${lessonId}/attempts`, {});
    if (response.ok) {
      setState({ name: "playing", start: response.data });
      return;
    }
    const { error, code, nextHeartAt } = response.error;
    setState({
      name: "idle",
      error: code === "NO_HEARTS" && nextHeartAt ? `${error} Your next heart arrives ${formatWait(nextHeartAt)}.` : error,
    });
  }

  function exit(to: "/learn" | "/review" = "/learn") {
    // Next.js keeps visited pages alive in the background, so reset here:
    // coming back to this lesson later shows the Start button, not old results.
    setState({ name: "idle" });
    router.push(to);
    router.refresh(); // so the path shows the newly completed lesson
  }

  return (
    <>
      {state.name === "idle" && state.error && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
          {state.error}
        </p>
      )}
      <button type="button" onClick={start} disabled={state.name !== "idle"} className={`${primaryButton} mt-6`}>
        {state.name === "starting" ? "Starting…" : "Start lesson"}
      </button>
      {state.name === "playing" && <LessonPlayer key={state.start.attemptId} start={state.start} onExit={exit} />}
    </>
  );
}
