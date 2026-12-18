import Link from "next/link";
import { formatWait } from "@/lib/client-api";

type Props = { dueCount: number; totalCount: number; nextDueAt: string | null };

// The way into review practice from the path. A gold badge shows what's due.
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
      className={`btn-3d flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 py-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600 ${
        due
          ? "border-gold-500 bg-gold-50 [--btn-edge:var(--color-gold-600)] hover:bg-gold-100"
          : "border-stone-200 bg-white [--btn-edge:var(--color-stone-200)] hover:border-stone-300"
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold">Review</span>
        <span className="block text-sm text-stone-600">{sub}</span>
      </span>
      {due && (
        <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-wine-600 px-2 font-display text-sm font-black text-white">
          {dueCount}
          <span className="sr-only"> due</span>
        </span>
      )}
    </Link>
  );
}
