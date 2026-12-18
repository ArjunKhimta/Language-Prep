import Link from "next/link";
import { formatWait } from "@/lib/client-api";
import { card } from "../styles";

type Props = { dueCount: number; totalCount: number; nextDueAt: string | null };

// The way into review practice from the path: a calm card, with a wine badge for what's due.
export function ReviewCard({ dueCount, totalCount, nextDueAt }: Props) {
  const due = dueCount > 0;
  const sub = due
    ? "Practise your mistakes: +1 XP and a heart back for each."
    : totalCount > 0 && nextDueAt
      ? `All caught up. Next review ${formatWait(nextDueAt)}.`
      : "Mistakes from lessons land here.";

  return (
    <Link
      href="/review"
      className={`${card} flex min-h-20 items-center gap-4 p-6 transition hover:bg-stone-50 motion-safe:active:scale-[0.99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600 sm:p-6`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold">Review</span>
        <span className="mt-2 block text-base text-stone-600">{sub}</span>
      </span>
      {due && (
        <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-wine-600 px-2 font-display text-sm font-black text-white">
          {dueCount}
          <span className="sr-only"> due</span>
        </span>
      )}
    </Link>
  );
}
