"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { findGermanVoice, listenGerman, recognitionConstructor, speakGerman, stopSpeaking, type ListenProblem, type Recognition } from "@/lib/speech";
import { card, link } from "../styles";
import { SpeakerIcon } from "./Listening";

type Props = {
  /** The German sentence to say, and its English meaning. */
  text: string;
  translation: string;
  /** What the browser heard (the answer that Check sends). */
  value: string;
  onChange: (heard: string) => void;
  /** "Can't speak now": neither right nor wrong (DECISIONS.md §8). */
  onSkip: () => void;
  disabled: boolean;
  labelledBy: string;
};

type Status = { name: "idle" } | { name: "listening"; interim: string } | { name: "problem"; problem: ListenProblem };

const PROBLEMS: Record<ListenProblem, string> = {
  blocked: "The microphone is blocked. Allow it for this site in your browser settings, or tap “Can't speak now”.",
  "no-speech": "Didn't catch that. Tap the mic and try again.",
  "no-mic": "No microphone was found. Tap “Can't speak now” to skip this one.",
  network: "Listening needs an internet connection. Try again, or tap “Can't speak now”.",
  failed: "Listening didn't work just now. Tap the mic to try again.",
};

const noSubscribe = () => () => {};

/**
 * A speaking exercise (DECISIONS.md §10): read the German sentence aloud, see
 * what the browser heard, and Check it, or re-record first as often as you like.
 * Nothing goes to the server until Check (or "Can't speak now").
 */
export function Speaking({ text, translation, value, onChange, onSkip, disabled, labelledBy }: Props) {
  // Known only in the browser; the server render assumes it can listen.
  const canListen = useSyncExternalStore(noSubscribe, () => recognitionConstructor() !== null, () => true);
  const [status, setStatus] = useState<Status>({ name: "idle" });
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const heardFinal = useRef(false);
  const interim = useRef("");

  useEffect(() => {
    let cancelled = false;
    findGermanVoice().then((found) => {
      if (!cancelled) setVoice(found);
    });
    return () => {
      cancelled = true;
      stopSpeaking();
      recognition.current?.abort();
    };
  }, []);

  // Stop listening once the answer is being checked.
  useEffect(() => {
    if (disabled) recognition.current?.abort();
  }, [disabled]);

  function toggleListening() {
    if (status.name === "listening") {
      recognition.current?.stop();
      return;
    }
    stopSpeaking();
    heardFinal.current = false;
    interim.current = "";
    setStatus({ name: "listening", interim: "" });
    recognition.current = listenGerman({
      onHeard: (heard, final) => {
        if (final) {
          heardFinal.current = true;
          if (heard) onChange(heard);
        } else {
          interim.current = heard;
          setStatus({ name: "listening", interim: heard });
        }
      },
      onProblem: (problem) => setStatus({ name: "problem", problem }),
      onEnd: () => {
        recognition.current = null;
        // Some browsers end on "stop" without a final result: keep what was heard.
        if (!heardFinal.current && interim.current) onChange(interim.current);
        setStatus((current) => (current.name === "listening" ? { name: "idle" } : current));
      },
    });
    if (!recognition.current) setStatus({ name: "problem", problem: "failed" });
  }

  const listening = status.name === "listening";
  const shown = listening ? status.interim : value;

  return (
    <div className="space-y-6">
      <div className={`${card} flex items-start gap-4 p-6`}>
        <p className="min-w-0 flex-1">
          <span lang="de" className="block text-2xl font-medium text-stone-900">
            {text}
          </span>
          <span className="mt-2 block text-base text-stone-600">{translation}</span>
        </p>
        {voice && (
          <button
            type="button"
            onClick={() => speakGerman(text, voice)}
            disabled={disabled || listening}
            aria-label="Hear it first"
            className="btn-3d flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gold-500 text-wine-900 [--btn-edge:var(--color-gold-600)] hover:bg-gold-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600 disabled:opacity-50"
          >
            <SpeakerIcon className="size-6" />
          </button>
        )}
      </div>

      {canListen ? (
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={toggleListening}
            disabled={disabled}
            aria-pressed={listening}
            aria-describedby={labelledBy}
            aria-label={listening ? "Stop listening" : "Tap and say it in German"}
            className="btn-3d relative flex size-24 items-center justify-center rounded-full bg-gold-500 text-wine-900 [--btn-edge:var(--color-gold-600)] hover:bg-gold-400 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600 disabled:opacity-50"
          >
            {listening && <span className="absolute inset-0 rounded-full border-4 border-gold-400 motion-safe:animate-ping" aria-hidden="true" />}
            <MicIcon className="size-12" />
          </button>
          <p className="text-center text-base font-semibold text-stone-700" aria-live="polite">
            {listening ? "Listening… tap to stop" : value ? "Tap the mic to say it again" : "Tap the mic and say it in German"}
          </p>
        </div>
      ) : (
        <p className="rounded-2xl bg-stone-100 p-4 text-base text-stone-700">
          This browser can&apos;t listen to speech (Chrome and Safari can). Tap “Can&apos;t speak now” to skip this one.
        </p>
      )}

      {shown && (
        <div className="rounded-2xl bg-stone-100 p-4" aria-live="polite">
          <p className="font-display text-sm font-extrabold uppercase tracking-wide text-stone-600">We heard</p>
          <p lang="de" className="mt-2 text-lg text-stone-800">
            “{shown}”
          </p>
        </div>
      )}

      {status.name === "problem" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-base text-red-700">
          {PROBLEMS[status.problem]}
        </p>
      )}

      <div className="text-center">
        <button type="button" onClick={onSkip} disabled={disabled || listening} className={`${link} min-h-12 px-2 text-base disabled:opacity-50`}>
          Can&apos;t speak now
        </button>
      </div>
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7" />
    </svg>
  );
}
