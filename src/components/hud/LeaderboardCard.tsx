import Link from "next/link";
import { card } from "../styles";

type Props = { you: { rank: number; xp: number } | null };

// The way into the weekly leaderboard from the path, under the Review card.
export function LeaderboardCard({ you }: Props) {
  return (
    <Link
      href="/leaderboard"
      className={`${card} flex min-h-20 items-center gap-4 p-6 transition hover:bg-stone-50 motion-safe:active:scale-[0.99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold">Leaderboard</span>
        <span className="mt-2 block text-base text-stone-600">
          {you ? `You're #${you.rank} this week with ${you.xp} XP.` : "Earn XP this week to join the board."}
        </span>
      </span>
      {you && (
        <span className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 px-2 font-display text-sm font-black text-stone-800">
          #{you.rank}
          <span className="sr-only"> this week</span>
        </span>
      )}
    </Link>
  );
}
