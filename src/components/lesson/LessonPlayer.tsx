"use client";

import { useCallback, useState, type FormEvent } from "react";
import type { AnswerResponse, CompleteResponse, StartAttemptResponse } from "@/lib/api-types";
import { postJson } from "@/lib/client-api";
import type { ClientExercise } from "@/lib/exercises";
import { ExerciseView } from "../exercises/ExerciseView";
import { TypeLabel } from "../exercise-types";
import { primaryButton } from "../styles";
import { FailedScreen } from "./FailedScreen";
import { FeedbackSheet } from "./FeedbackSheet";
import { HintButton } from "./HintButton";
import { LearnStep } from "./LearnStep";
import { QuitSheet } from "./QuitSheet";
import { ResultsScreen } from "./ResultsScreen";
import { Screen } from "./Screen";
import { TopBar } from "./TopBar";

type Phase =
  | { name: "learn" }
  | { name: "answering"; error?: string }
  | { name: "checking" }
  | { name: "feedback"; result: AnswerResponse; answer: string | string[] }
  | { name: "completing"; error?: string }
  | { name: "results"; results: CompleteResponse }
  | { name: "failed"; nextHeartAt: string | null }
  | { name: "ended"; message: string };

type Props = {
  start: StartAttemptResponse;
  /** Leave the player: to the path, or to review practice from the out-of-hearts screen. */
  onExit: (to?: "/learn" | "/review") => void;
};

/**
 * Plays one lesson attempt: the Learn step (new words, a tip and a quick match,
 * when the lesson has one), then answer, see feedback, continue, and the results.
 * Every answer is checked by the server (DECISIONS.md §7). Keyed on the
 * attempt id by its parent, so a new attempt always starts fresh.
 */
export function LessonPlayer({ start, onExit }: Props) {
  const { attemptId, exercises } = start;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>(start.learn ? { name: "learn" } : { name: "answering" });
  // Hints shown so far, by exercise id. Any hint cancels the perfect bonus (on the server).
  const [hints, setHints] = useState<Record<string, string>>({});
  const [hearts, setHearts] = useState(start.hearts);
  const [answered, setAnswered] = useState(0);
  const [text, setText] = useState(""); // multiple choice, fill in the blank, listening
  const [words, setWords] = useState<number[]>([]); // word bank: positions of the chosen words
  const [quitting, setQuitting] = useState(false);
  // Counts hearts lost so far; each new number replays the heart's wobble.
  const [heartLosses, setHeartLosses] = useState(0);

  const exercise = exercises[index];
  const isLast = index === exercises.length - 1;
  const canCheck = exercise.type === "WORD_BANK" ? words.length > 0 : text.trim().length > 0;

  function givenAnswer(ex: ClientExercise): string | string[] {
    return ex.type === "WORD_BANK" ? words.map((i) => ex.data.words[i]) : text;
  }

  async function check() {
    if (!canCheck) return;
    setPhase({ name: "checking" });
    const answer = givenAnswer(exercise);
    const response = await postJson<AnswerResponse>(`/api/attempts/${attemptId}/answers`, {
      exerciseId: exercise.id,
      answer,
    });
    if (response.ok) {
      if (response.data.hearts < hearts) setHeartLosses((n) => n + 1);
      setHearts(response.data.hearts);
      setAnswered(response.data.answeredCount);
      setPhase({ name: "feedback", result: response.data, answer });
    } else if (response.error.code === "NO_HEARTS") {
      setHearts(0);
      setPhase({ name: "failed", nextHeartAt: response.error.nextHeartAt ?? null });
    } else if (response.error.code === "ATTEMPT_FINISHED") {
      setPhase({ name: "ended", message: response.error.error });
    } else {
      // Offline or a server error: stay on the exercise. Checking again is
      // safe, because a repeated answer returns the first result.
      setPhase({ name: "answering", error: response.error.error });
    }
  }

  /** "Can't speak now" on a speaking exercise: neither right nor wrong, straight on to the next one. */
  async function skip() {
    if (phase.name !== "answering") return;
    setPhase({ name: "checking" });
    const response = await postJson<AnswerResponse>(`/api/attempts/${attemptId}/answers`, { exerciseId: exercise.id, skip: true });
    if (response.ok) {
      setHearts(response.data.hearts);
      setAnswered(response.data.answeredCount);
      next(response.data);
    } else if (response.error.code === "NO_HEARTS") {
      setHearts(0);
      setPhase({ name: "failed", nextHeartAt: response.error.nextHeartAt ?? null });
    } else if (response.error.code === "ATTEMPT_FINISHED") {
      setPhase({ name: "ended", message: response.error.error });
    } else {
      setPhase({ name: "answering", error: response.error.error });
    }
  }

  async function complete() {
    setPhase({ name: "completing" });
    const response = await postJson<CompleteResponse>(`/api/attempts/${attemptId}/complete`);
    if (response.ok) {
      setPhase({ name: "results", results: response.data });
    } else if (response.error.code === "ATTEMPT_FAILED") {
      setPhase({ name: "failed", nextHeartAt: response.error.nextHeartAt ?? null });
    } else if (response.error.code === "ALREADY_COMPLETED" || response.error.code === "NOT_FINISHED") {
      setPhase({ name: "ended", message: response.error.error });
    } else {
      setPhase({ name: "completing", error: response.error.error });
    }
  }

  function next(result: AnswerResponse) {
    if (result.status === "FAILED") {
      setPhase({ name: "failed", nextHeartAt: result.nextHeartAt });
    } else if (isLast) {
      void complete();
    } else {
      setIndex(index + 1);
      setText("");
      setWords([]);
      setPhase({ name: "answering" });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase.name === "answering") void check();
    else if (phase.name === "feedback") next(phase.result);
    else if (phase.name === "completing" && phase.error) void complete();
  }

  const stay = useCallback(() => setQuitting(false), []);

  if (phase.name === "learn" && start.learn) {
    return (
      <Screen>
        <LearnStep
          learn={start.learn}
          firstTime={start.firstTime}
          hearts={hearts}
          totalExercises={exercises.length}
          onDone={() => setPhase({ name: "answering" })}
          onQuit={() => setQuitting(true)}
        />
        {quitting && <QuitSheet onStay={stay} onQuit={() => onExit()} />}
      </Screen>
    );
  }

  if (phase.name === "results") {
    return (
      <Screen>
        <ResultsScreen results={phase.results} onContinue={() => onExit()} />
      </Screen>
    );
  }
  if (phase.name === "failed") {
    return (
      <Screen>
        <FailedScreen nextHeartAt={phase.nextHeartAt} onReview={() => onExit("/review")} onBack={() => onExit()} />
      </Screen>
    );
  }
  if (phase.name === "ended") {
    return (
      <Screen>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 sm:px-6 text-center">
          <h1 className="text-2xl">{phase.message}</h1>
          <button type="button" onClick={() => onExit()} className={`${primaryButton} mt-8`}>
            Back to path
          </button>
        </div>
      </Screen>
    );
  }

  const inputDisabled = phase.name !== "answering";
  const promptId = `prompt-${exercise.id}`;

  return (
    <Screen>
      <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
        <TopBar
          answered={answered}
          total={exercises.length}
          hearts={hearts}
          heartLosses={heartLosses}
          onQuit={() => setQuitting(true)}
        />

        <main className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <TypeLabel type={exercise.type} className="mb-4" />
          <h1 id={promptId} className="mb-6 text-2xl text-stone-900 sm:text-3xl">
            {exercise.prompt}
          </h1>
          {/* Pops on a right answer and shakes on a wrong one (globals.css; off with reduced motion). */}
          <div className={phase.name === "feedback" ? (phase.result.correct ? "anim-pop" : "anim-shake") : undefined}>
            {/* Keyed on the exercise, so each one starts with fresh internal state. */}
            <ExerciseView
              key={exercise.id}
              exercise={exercise}
              text={text}
              onText={setText}
              words={words}
              onWords={setWords}
              disabled={inputDisabled}
              promptId={promptId}
              correctAnswer={phase.name === "feedback" ? phase.result.correctAnswer : null}
              onSkip={() => void skip()}
            />
          </div>
          {(exercise.type === "FILL_BLANK" || exercise.type === "WORD_BANK") &&
            (hints[exercise.id] || phase.name === "answering" || phase.name === "checking") && (
              <HintButton
                key={exercise.id}
                attemptId={attemptId}
                exerciseId={exercise.id}
                hint={hints[exercise.id] ?? null}
                onHint={(hint) => setHints((shown) => ({ ...shown, [exercise.id]: hint }))}
                disabled={phase.name !== "answering"}
              />
            )}
        </main>

        {phase.name === "feedback" ? (
          <FeedbackSheet
            result={phase.result}
            continueLabel={isLast && phase.result.status !== "FAILED" ? "See results" : "Continue"}
            explain={{ exerciseId: exercise.id, answer: phase.answer }}
          />
        ) : (
          <div className="border-t-2 border-stone-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mx-auto w-full max-w-2xl">
              {(phase.name === "answering" || phase.name === "completing") && phase.error && (
                <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
                  {phase.error}
                </p>
              )}
              {phase.name === "completing" ? (
                <button type="submit" disabled={!phase.error} className={primaryButton}>
                  {phase.error ? "Try again" : "Saving your results…"}
                </button>
              ) : (
                <button type="submit" disabled={!canCheck || phase.name === "checking"} className={primaryButton}>
                  {phase.name === "checking" ? "Checking…" : "Check"}
                </button>
              )}
            </div>
          </div>
        )}
      </form>

      {quitting && <QuitSheet onStay={stay} onQuit={() => onExit()} />}
    </Screen>
  );
}
