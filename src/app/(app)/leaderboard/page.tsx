import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import type { LeaderboardEntry } from "@/lib/game/leaderboard";
import { getLeaderboard } from "@/lib/leaderboard";
import { card, eyebrow, link, secondaryButton } from "@/components/styles";

export const metadata: Metadata = { title: "Leaderboard · Language Prep" };

// The weekly leaderboard (DECISIONS.md §13): this week's XP, Monday to Sunday
// in your own time zone, first names only.
export default function LeaderboardPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[1.75rem] bg-stone-200" aria-busy="true" aria-label="Loading the leaderboard" />}>
      <WeeklyBoard />
    </Suspense>
  );
}

/** "Mon 14 Dec" for a "2026-12-14" calendar date. */
function dayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

async function WeeklyBoard() {
  const user = await getCurrentUser();
  if (!user?.courseId) {
    return <p className="text-stone-600">Your session has ended. Please log out and log in again.</p>;
  }
  const board = await getLeaderboard(user);

  return (
    <section className={`${card} p-6 sm:p-8`} aria-labelledby="leaderboard-title">
      <p className={eyebrow}>Leaderboard</p>
      <h1 id="leaderboard-title" className="mt-2 text-3xl font-black text-wine-700">
        This week
      </h1>
      <p className="mt-2 text-stone-600">
        {dayLabel(board.weekStart)} to {dayLabel(board.weekEnd)}. XP from lessons and review counts, and the board resets on Monday.
      </p>

      {board.entries.length > 0 ? (
        <ol className="mt-6 space-y-2" aria-label="Top learners this week">
          {board.entries.map((entry, index) => (
            <Row key={index} entry={entry} />
          ))}
        </ol>
      ) : (
        <p className="mt-6 rounded-2xl bg-stone-100 p-4 text-stone-700">Nobody has earned XP yet this week. Be the first!</p>
      )}

      {board.yourRow && (
        <>
          <p className="mt-2 text-center font-display text-lg font-black text-stone-600" aria-hidden="true">
            ⋯
          </p>
          <ol className="mt-2" aria-label="Your place">
            <Row entry={board.yourRow} />
          </ol>
        </>
      )}

      {!board.you && board.entries.length > 0 && (
        <p className="mt-6 text-stone-700">
          Earn XP this week to join the board.{" "}
          <Link href="/learn" className={`${link} inline-flex min-h-12 items-center`}>
            Start a lesson
          </Link>
        </p>
      )}

      <Link href="/learn" className={`${secondaryButton} mt-6 w-full`}>
        Back to path
      </Link>
    </section>
  );
}

function Row({ entry }: { entry: LeaderboardEntry }) {
  const top = entry.rank <= 3;
  return (
    <li
      className={`flex min-h-16 items-center gap-4 rounded-2xl border-2 px-4 py-2 ${
        entry.isYou ? "border-gold-500 bg-gold-50" : "border-transparent"
      }`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-base font-black ${
          top ? "bg-gold-500 text-wine-900" : "bg-stone-100 text-stone-700"
        }`}
      >
        <span className="sr-only">Rank </span>
        {entry.rank}
      </span>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-wine-50 font-display text-lg font-black text-wine-700" aria-hidden="true">
        {[...entry.firstName][0]?.toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
        <span className="truncate font-display text-lg font-extrabold text-stone-900">{entry.firstName}</span>
        {entry.isYou && <span className="text-base text-stone-700">(you)</span>}
        {entry.isSample && (
          <span className="rounded-md bg-stone-100 px-2 py-1 font-display text-xs font-extrabold uppercase tracking-wider text-stone-700">
            Sample
          </span>
        )}
      </span>
      <span className="shrink-0 font-display text-lg font-extrabold text-stone-900">
        {entry.xp} <span className="text-base font-bold text-stone-600">XP</span>
      </span>
    </li>
  );
}
