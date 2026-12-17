"use client";

import { useEffect, useRef, useState } from "react";
import { findGermanVoice, speakGerman, stopSpeaking } from "@/lib/speech";
import { GermanKeys } from "./GermanKeys";

type Props = {
  text: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  labelledBy: string;
};

type VoiceState = { status: "checking" } | { status: "ready"; voice: SpeechSynthesisVoice } | { status: "none" };

export function Listening({ text, value, onChange, disabled, labelledBy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [voice, setVoice] = useState<VoiceState>({ status: "checking" });

  useEffect(() => {
    let cancelled = false;
    findGermanVoice().then((found) => {
      if (!cancelled) setVoice(found ? { status: "ready", voice: found } : { status: "none" });
    });
    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, []);

  function play(rate: number) {
    if (voice.status === "ready") speakGerman(text, voice.voice, rate);
    inputRef.current?.focus();
  }

  return (
    <div className="space-y-6">
      {voice.status === "none" ? (
        // DECISIONS.md §10: no German voice on this device, so show the text instead.
        <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <p className="text-sm text-amber-900">This device has no German voice, so here is the sentence to type:</p>
          <p className="mt-2 text-2xl font-medium" lang="de">
            {text}
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => play(1)}
            disabled={voice.status !== "ready"}
            className="flex size-24 items-center justify-center rounded-3xl bg-teal-600 text-white shadow-md transition active:scale-95 disabled:opacity-50"
            aria-label="Play the sentence"
          >
            <SpeakerIcon className="size-12" />
          </button>
          <button
            type="button"
            onClick={() => play(0.7)}
            disabled={voice.status !== "ready"}
            className="flex min-h-14 items-center gap-2 rounded-2xl border-2 border-slate-300 bg-white px-4 font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-50"
            aria-label="Play the sentence slowly"
          >
            <SpeakerIcon className="size-6" /> Slow
          </button>
        </div>
      )}

      <div className="space-y-3">
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-labelledby={labelledBy}
          placeholder="Type in German"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          lang="de"
          className="block min-h-14 w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-xl placeholder:text-slate-400 focus:border-teal-600 focus:outline-none disabled:bg-slate-50"
        />
        <GermanKeys inputRef={inputRef} value={value} onChange={onChange} disabled={disabled} />
      </div>
    </div>
  );
}

function SpeakerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M5 9.5h3l4.5-4v13L8 14.5H5z" fill="currentColor" />
      <path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" />
    </svg>
  );
}
