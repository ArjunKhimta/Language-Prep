"use client";

import { useEffect, useReducer, useState } from "react";
import type { LearnCard, LearnContent } from "@/lib/content/schema";
import { cardGerman, matchDone, matchReducer, speechText, startMatch, type MatchState } from "@/lib/learn";
import { findGermanVoice, speakGerman, stopSpeaking } from "@/lib/speech";
import { SpeakerIcon } from "../exercises/Listening";
import { card, eyebrow, link, primaryButton, tile } from "../styles";
import { BulbIcon } from "./HintButton";
import { TopBar } from "./TopBar";

// The Learn step before a lesson's exercises (DECISIONS.md §10): the new words
// as flip cards, one grammar tip, then a quick 3-pair match. All from the
// lesson's data. No XP and no hearts; replays can skip it. Flips and shakes
// only move when the device allows motion.

type Props = {
  learn: LearnContent;
  /** True until the lesson has been completed once. Replays get a Skip button. */
  firstTime: boolean;
  hearts: number;
  totalExercises: number;
  onDone: () => void;
  onQuit: () => void;
};

type Voice = SpeechSynthesisVoice | null;

export function LearnStep({ learn, firstTime, hearts, totalExercises, onDone, onQuit }: Props) {
  const steps = learn.cards.length + 2; // the cards, the tip, the match
  const [step, setStep] = useState(0);
  const [voice, setVoice] = useState<Voice>(null);
  // Picked once per lesson start. The player only renders in the browser, so the shuffle can't mismatch.
  const [match, tap] = useReducer(matchReducer, learn.cards, startMatch);

  useEffect(() => {
    let cancelled = false;
    findGermanVoice().then((found) => {
      if (!cancelled) setVoice(found);
    });
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, []);

  const say = voice ? (text: string) => speakGerman(speechText(text), voice) : null;
  const onCard = step < learn.cards.length;
  const onTip = step === learn.cards.length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar answered={0} total={totalExercises} hearts={hearts} heartLosses={0} onQuit={onQuit} />

      <main className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mb-6 flex min-h-12 items-center justify-between gap-4">
          <p className={eyebrow}>
            {onCard ? "New words" : onTip ? "Tip" : "Quick check"} · {step + 1} of {steps}
          </p>
          {!firstTime && (
            <button type="button" onClick={onDone} className={`${link} min-h-12 px-2 text-base`}>
              Skip to exercises
            </button>
          )}
        </div>

        {onCard ? (
          <WordCard key={step} card={learn.cards[step]} say={say} />
        ) : onTip ? (
          <TipCard tip={learn.tip} say={say} />
        ) : (
          <MatchCheck state={match} onTap={(side, id) => tap({ type: "tap", side, id })} />
        )}
      </main>

      <div className="border-t-2 border-stone-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mx-auto w-full max-w-2xl">
          {onCard || onTip ? (
            <button type="button" onClick={() => setStep(step + 1)} className={primaryButton}>
              {onTip ? "Quick check" : "Next"}
            </button>
          ) : (
            <button type="button" onClick={onDone} disabled={!matchDone(match)} className={primaryButton}>
              {matchDone(match) ? "Start exercises" : `Match all ${match.pairs.length} to start`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Word card ----------

function WordCard({ card: word, say }: { card: LearnCard; say: ((text: string) => void) | null }) {
  const [flipped, setFlipped] = useState(false);
  const german = cardGerman(word);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setFlipped(!flipped)}
        aria-pressed={flipped}
        className={`${card} flex min-h-64 w-full flex-col items-center justify-center px-6 py-8 text-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600`}
      >
        {/* Keyed on the side, so the new face turns in (globals.css: anim-flip-in). */}
        <span key={flipped ? "back" : "front"} className="anim-flip-in flex w-full flex-col items-center">
          <span lang="de" className={`flex flex-wrap items-baseline justify-center gap-2 font-display font-black text-stone-900 ${flipped ? "text-2xl" : "text-4xl"}`}>
            {word.article && (
              <span className="rounded-xl bg-wine-50 px-2 text-wine-700" data-article={word.article}>
                {word.article}
              </span>
            )}
            <span>{word.de}</span>
          </span>
          {flipped && (
            <>
              <span className="mt-4 font-display text-3xl font-extrabold text-wine-700">{word.en}</span>
              {word.plural && (
                <span className="mt-2 text-base text-stone-600">
                  Plural: <span lang="de" className="font-bold text-stone-800">die {word.plural}</span>
                </span>
              )}
            </>
          )}
          <span className="mt-6 text-sm font-semibold text-stone-600">
            {flipped ? "Tap to flip back" : "Tap to see the English"}
          </span>
        </span>
      </button>
      <p className="sr-only" aria-live="polite">
        {flipped ? `${german} means ${word.en}` : ""}
      </p>
      {say && <SpeakButton label={`Say “${german}”`} onClick={() => say(german)} />}
    </div>
  );
}

function SpeakButton({ label, onClick, className = "absolute top-4 right-4" }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`btn-3d flex size-12 items-center justify-center rounded-2xl bg-gold-500 text-wine-900 [--btn-edge:var(--color-gold-600)] hover:bg-gold-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600 ${className}`}
    >
      <SpeakerIcon className="size-6" />
    </button>
  );
}

// ---------- Tip ----------

function TipCard({ tip, say }: { tip: LearnContent["tip"]; say: ((text: string) => void) | null }) {
  return (
    <section className={`${card} p-6`} aria-labelledby="learn-tip-title">
      <p className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-wine-600">
        <BulbIcon className="size-5" /> Grammar tip
      </p>
      <h1 id="learn-tip-title" className="mt-4 text-2xl text-stone-900">
        {tip.title}
      </h1>
      <p className="mt-2 text-base text-stone-800">{tip.body}</p>
      {tip.example && (
        <div className="mt-6 flex items-center gap-4 rounded-2xl bg-stone-100 p-4">
          <p className="flex-1">
            <span lang="de" className="block font-bold text-stone-900">
              {tip.example.de}
            </span>
            <span className="block text-base text-stone-600">{tip.example.en}</span>
          </p>
          {say && <SpeakButton label="Say the example" onClick={() => say(tip.example!.de)} className="shrink-0" />}
        </div>
      )}
    </section>
  );
}

// ---------- Match check ----------

function MatchCheck({ state, onTap }: { state: MatchState; onTap: (side: "left" | "right", id: number) => void }) {
  const byId = new Map(state.pairs.map((pair) => [pair.id, pair]));
  const done = matchDone(state);

  const status = done
    ? "All matched. Ready for the exercises!"
    : state.wrong
      ? "Not a pair. Try again."
      : state.matched.length > 0
        ? `${state.matched.length} of ${state.pairs.length} matched`
        : "";

  function column(side: "left" | "right") {
    return (
      <ul className="space-y-4" aria-label={side === "left" ? "German" : "English"}>
        {state[side].map((id) => {
          const pair = byId.get(id)!;
          const matched = state.matched.includes(id);
          const selected = state.selected[side] === id;
          const wrong = state.wrong?.[side] === id;
          const look = matched
            ? "border-green-600 bg-green-50 text-green-800"
            : wrong
              ? "anim-shake border-red-600 bg-red-50 text-red-800"
              : selected
                ? "border-gold-500 bg-gold-50 text-stone-900 [--btn-edge:var(--color-gold-500)]"
                : "border-stone-200 bg-white text-stone-800 [--btn-edge:var(--color-stone-300)]";
          return (
            <li key={`${side}-${id}-${wrong ? "wrong" : ""}`}>
              <button
                type="button"
                onClick={() => onTap(side, id)}
                disabled={matched}
                aria-pressed={selected}
                lang={side === "left" ? "de" : undefined}
                className={`${tile} flex min-h-14 w-full items-center justify-center gap-2 px-4 py-2 text-center text-base font-bold ${look}`}
              >
                {matched && <span aria-hidden="true">✓</span>}
                {wrong && <span aria-hidden="true">✕</span>}
                <span>{side === "left" ? pair.de : pair.en}</span>
                {matched && <span className="sr-only">(matched)</span>}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <section aria-labelledby="learn-match-title">
      <h1 id="learn-match-title" className="text-2xl text-stone-900">
        Match the pairs
      </h1>
      <p className="mt-2 text-base text-stone-600">Tap a German word, then its English.</p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        {column("left")}
        {column("right")}
      </div>
      <p className="mt-6 min-h-6 text-base font-semibold text-stone-700" role="status">
        {status}
      </p>
    </section>
  );
}
