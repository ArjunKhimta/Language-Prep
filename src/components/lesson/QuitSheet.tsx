"use client";

import { useEffect, useRef } from "react";
import { primaryButton, secondaryButton } from "../styles";

export function QuitSheet({ onStay, onQuit }: { onStay: () => void; onQuit: () => void }) {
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
          Quit this lesson?
        </h2>
        <p id="quit-body" className="mt-2 text-stone-600">
          Your progress in this lesson won&apos;t be saved. Hearts you&apos;ve lost stay lost.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button ref={stayRef} type="button" onClick={onStay} className={primaryButton}>
            Keep learning
          </button>
          <button type="button" onClick={onQuit} className={`${secondaryButton} w-full text-red-700`}>
            Quit lesson
          </button>
        </div>
      </div>
    </div>
  );
}
