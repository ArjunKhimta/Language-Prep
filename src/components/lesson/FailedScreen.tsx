"use client";

import { formatWait } from "@/lib/client-api";
import { primaryButton } from "../styles";
import { HeartIcon } from "./TopBar";

// The lesson ended at zero hearts (DECISIONS.md §8): no XP, not completed.
// M4 polishes this screen and M5 adds a link to review practice.
export function FailedScreen({ nextHeartAt, onBack }: { nextHeartAt: string | null; onBack: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-8 text-center">
      <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-rose-50 text-rose-300 ring-1 ring-rose-200">
        <HeartIcon className="size-10" />
      </span>
      <h1 className="mt-4 text-3xl font-bold">Out of hearts</h1>
      <p className="mt-3 text-slate-600">
        This lesson has ended, so it doesn&apos;t count and earns no XP. Your mistakes are saved for review.
      </p>
      {nextHeartAt && (
        <p className="mt-3 font-semibold text-slate-800">Your next heart arrives {formatWait(nextHeartAt)}.</p>
      )}
      <button type="button" onClick={onBack} className={`${primaryButton} mt-8`} autoFocus>
        Back to path
      </button>
    </div>
  );
}
