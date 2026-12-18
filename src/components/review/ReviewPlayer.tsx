"use client";

import { useCallback, useState, type FormEvent } from "react";
import type { ReviewAnswerResponse, ReviewItemForClient, ReviewListResponse } from "@/lib/api-types";
import { postJson } from "@/lib/client-api";
import type { ClientExercise } from "@/lib/exercises";
import { REVIEW_INTERVAL_DAYS } from "@/lib/game/review";
import { ExerciseView } from "../exercises/ExerciseView";
import { FeedbackSheet } from "../lesson/FeedbackSheet";
import { QuitSheet } from "../lesson/QuitSheet";
import { Screen } from "../lesson/Screen";
import { TopBar } from "../lesson/TopBar";
import { TypeLabel } from "../exercise-types";
import { primaryButton } from "../styles";
import { ReviewSummary, type ReviewStats } from "./ReviewSummary";

/** One turn in the session. An item answered wrongly comes back once, at the end. */
type Turn = { item: ReviewItemForClient; retry: boolean };

type Phase =
  | { name: "answering"; error?: string }
  | { name: "checking" }
  | { name: "feedback"; result: ReviewAnswerResponse; answer: string | string[] }
  | { name: "summary" };

type Props = { start: ReviewListResponse; onExit: () => void; onAgain: () => void };

/**
 * Plays one review session (DECISIONS.md §9): each due item once, then any it
 * got wrong once more at the end. Answers are checked on the server; review
 * never costs a heart, and a right answer earns 1 XP and a heart.
 */
export function ReviewPlayer({ start, onExit, onAgain }: Props) {
  const [turns, setTurns] = useState<Turn[]>(() => start.items.map((item) => ({ item, retry: false })));
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ name: "answering" });
  const [hearts, setHearts] = useState(start.hearts.current);
  const [heartGains, setHeartGains] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [text, setText] = useState("");
  const [words, setWords] = useState<number[]>([]);
  const [quitting, setQuitting] = useState(false);
  // Items whose last answer this session was wrong: they're still due now.
  const [stillWrong, setStillWrong] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<ReviewStats>({ answered: 0, correct: 0, xp: 0, heartsGained: 0, cleared: 0 });

  const turn = turns[index];
  const exercise = turn?.item.exercise;
  const canCheck = exercise ? (exercise.type === "WORD_BANK" ? words.length > 0 : text.trim().length > 0) : false;

  function givenAnswer(ex: ClientExercise): string | string[] {
    return ex.type === "WORD_BANK" ? words.map((i) => ex.data.words[i]) : text;
  }

  function advance() {
    if (index + 1 < turns.length) {
      setIndex(index + 1);
      setText("");
      setWords([]);
      setPhase({ name: "answering" });
    } else {
      setPhase({ name: "summary" });
    }
  }

  async function check() {
    if (!canCheck || !turn) return;
    setPhase({ name: "checking" });
    const answer = givenAnswer(turn.item.exercise);
    const response = await postJson<ReviewAnswerResponse>(`/api/review/${turn.item.reviewItemId}/answer`, { answer });

    if (!response.ok) {
      // Already practised (a double tap, or a retry that got through the first
      // time), or gone from the queue: nothing to earn, so move on quietly.
      if (response.error.code === "NOT_DUE" || response.status === 404) {
        advance();
        return;
      }
      setPhase({ name: "answering", error: response.error.error });
      return;
    }

    const result = response.data;
    const id = turn.item.reviewItemId;
    setAnswered((n) => n + 1);
    setHearts(result.hearts);
    if (result.heartGained) setHeartGains((n) => n + 1);
    setStats((s) => ({
      answered: s.answered + 1,
      correct: s.correct + (result.correct ? 1 : 0),
      xp: s.xp + result.xpEarned,
      heartsGained: s.heartsGained + (result.heartGained ? 1 : 0),
      cleared: s.cleared + (result.removed ? 1 : 0),
    }));
    setStillWrong((set) => {
      const next = new Set(set);
      if (result.correct) next.delete(id);
      else next.add(id);
      return next;
    });
    // A first wrong answer: ask it once more at the end of the session.
    if (!result.correct && !turn.retry) {
      setTurns((list) => [...list, { item: { ...turn.item, box: 1 }, retry: true }]);
    }
    setPhase({ name: "feedback", result, answer });
  }

  /** "Can't speak now": nothing is sent, and the item stays due for next time. */
  function skip() {
    if (phase.name !== "answering") return;
    setAnswered((n) => n + 1);
    advance();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase.name === "answering") void check();
    else if (phase.name === "feedback") advance();
  }

  const stay = useCallback(() => setQuitting(false), []);

  if (phase.name === "summary" || !turn) {
    const moreDue = Math.max(0, start.dueCount - start.items.length) + stillWrong.size;
    return (
      <Screen>
        <ReviewSummary stats={stats} moreDue={moreDue} onAgain={onAgain} onDone={onExit} />
      </Screen>
    );
  }

  const promptId = `prompt-review-${turn.item.reviewItemId}-${index}`;
  const isLast = index === turns.length - 1;
  const lastTurnWillRepeat = phase.name === "feedback" && !phase.result.correct && !turn.retry;

  return (
    <Screen>
      <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
        <TopBar
          answered={answered}
          total={turns.length}
          hearts={hearts}
          heartLosses={0}
          heartGains={heartGains}
          quitLabel="Stop review"
          onQuit={() => setQuitting(true)}
        />

        <main className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          <p className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
            <TypeLabel type={turn.item.exercise.type} />
            <span className="text-sm font-semibold text-stone-600">{turn.retry ? "One more try" : `Review · box ${turn.item.box}`}</span>
          </p>
          <h1 id={promptId} className="mb-6 text-2xl text-stone-900 sm:text-3xl">
            {turn.item.exercise.prompt}
          </h1>
          <div className={phase.name === "feedback" ? (phase.result.correct ? "anim-pop" : "anim-shake") : undefined}>
            <ExerciseView
              key={`${turn.item.reviewItemId}-${index}`}
              exercise={turn.item.exercise}
              text={text}
              onText={setText}
              words={words}
              onWords={setWords}
              disabled={phase.name !== "answering"}
              promptId={promptId}
              correctAnswer={phase.name === "feedback" ? phase.result.correctAnswer : null}
              onSkip={skip}
            />
          </div>
        </main>

        {phase.name === "feedback" ? (
          <FeedbackSheet
            result={{ ...phase.result, answeredCount: answered }}
            extra={<ReviewOutcome result={phase.result} willRepeat={lastTurnWillRepeat} />}
            continueLabel={isLast && !lastTurnWillRepeat ? "Finish" : "Continue"}
            explain={{ exerciseId: turn.item.exercise.id, answer: phase.answer }}
          />
        ) : (
          <div className="border-t-2 border-stone-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            <div className="mx-auto w-full max-w-2xl">
              {phase.name === "answering" && phase.error && (
                <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
                  {phase.error}
                </p>
              )}
              <button type="submit" disabled={!canCheck || phase.name === "checking"} className={primaryButton}>
                {phase.name === "checking" ? "Checking…" : "Check"}
              </button>
            </div>
          </div>
        )}
      </form>

      {quitting && (
        <QuitSheet
          onStay={stay}
          onQuit={onExit}
          title="Stop reviewing?"
          body="Everything you’ve answered so far is saved. The rest stays in your review queue."
          quitLabel="Stop review"
        />
      )}
    </Screen>
  );
}

/** "+1 XP · +1 heart · Box 3, next review in 3 days", or where a wrong answer sent the item. */
function ReviewOutcome({ result, willRepeat }: { result: ReviewAnswerResponse; willRepeat: boolean }) {
  if (!result.correct) {
    return (
      <p className="mt-4 font-semibold text-red-900">
        Back to box 1. {willRepeat ? "You’ll get one more try at the end." : "It stays in your review queue."}
      </p>
    );
  }

  const rewards = [`+${result.xpEarned} XP`, ...(result.heartGained ? ["+1 heart"] : [])].join(" · ");
  const where = result.removed
    ? "Cleared from your review queue!"
    : result.box !== null && result.box >= 2
      ? `Box ${result.box}, next review ${whenText(REVIEW_INTERVAL_DAYS[result.box as 2 | 3 | 4 | 5])}.`
      : null;

  return (
    <p className="mt-4 text-green-900">
      <span className="font-display font-extrabold text-green-700">{rewards}</span>
      {where && <span className="block">{where}</span>}
    </p>
  );
}

function whenText(days: number): string {
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
