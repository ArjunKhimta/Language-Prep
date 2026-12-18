"use client";

import { useEffect, useRef } from "react";
import { primaryButton, secondaryButton } from "../styles";

type Props = {
  onStay: () => void;
  onQuit: () => void;
  title?: string;
  body?: string;
  quitLabel?: string;
};

export function QuitSheet({
  onStay,
  onQuit,
  title = "Quit this lesson?",
  body = "Your progress in this lesson won’t be saved. Hearts you’ve lost stay lost.",
  quitLabel = "Quit lesson",
}: Props) {
  const stayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stayRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onStay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStay]);

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-stone-900/40 sm:items-center" onClick={onStay}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="quit-title"
        aria-describedby="quit-body"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
      >
        <h2 id="quit-title" className="text-2xl text-wine-700">
          {title}
        </h2>
        <p id="quit-body" className="mt-2 text-stone-600">
          {body}
        </p>
        <div className="mt-6 flex flex-col gap-4">
          <button ref={stayRef} type="button" onClick={onStay} className={primaryButton}>
            Keep learning
          </button>
          <button type="button" onClick={onQuit} className={`${secondaryButton} w-full text-red-700`}>
            {quitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
