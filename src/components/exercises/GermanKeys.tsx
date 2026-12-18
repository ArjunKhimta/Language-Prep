"use client";

import type { RefObject } from "react";
import { tile } from "../styles";

const KEYS = ["ä", "ö", "ü", "ß"] as const;

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

/**
 * ä ö ü ß buttons under a typed answer, for keyboards that don't have them.
 * They insert at the cursor and keep the input focused, so a phone keyboard
 * stays open.
 */
export function GermanKeys({ inputRef, value, onChange, disabled }: Props) {
  function insert(char: string) {
    const input = inputRef.current;
    const start = input?.selectionStart ?? value.length;
    const end = input?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + char + value.slice(end));
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + 1, start + 1);
    });
  }

  return (
    <div className="flex gap-2" role="group" aria-label="German letters">
      {KEYS.map((char) => (
        <button
          key={char}
          type="button"
          disabled={disabled}
          // Keep focus in the input, so the phone keyboard doesn't close.
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => insert(char)}
          className={`${tile} min-h-12 min-w-12 border-stone-200 bg-white font-display text-xl font-extrabold text-stone-800 [--btn-edge:var(--color-stone-300)] disabled:opacity-50`}
          aria-label={`Type ${char}`}
        >
          {char}
        </button>
      ))}
    </div>
  );
}
