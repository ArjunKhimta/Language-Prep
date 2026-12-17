"use client";

import { useEffect, useRef } from "react";
import { GermanKeys } from "./GermanKeys";

type Props = {
  sentence: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  labelledBy: string;
};

export function FillBlank({ sentence, value, onChange, disabled, labelledBy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [before, after] = sentence.split("___");

  // Put the cursor in the gap straight away.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-3 text-2xl leading-relaxed" lang="de">
        {before.trim() && <span>{before.trim()}</span>}
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-labelledby={labelledBy}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          lang="de"
          className="min-h-12 w-40 rounded-xl border-2 border-stone-200 border-b-4 bg-white px-3 text-2xl focus:border-wine-600 focus:outline-none focus:ring-3 focus:ring-wine-600/20 disabled:bg-stone-50"
        />
        {after.trim() && <span>{after.trim()}</span>}
      </p>
      <GermanKeys inputRef={inputRef} value={value} onChange={onChange} disabled={disabled} />
    </div>
  );
}
