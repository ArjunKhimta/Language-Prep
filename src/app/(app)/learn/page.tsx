import type { Metadata } from "next";
import { Suspense } from "react";
import { canViewAdmin } from "@/lib/admin/roles";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getProgressSummary } from "@/lib/me";
import { getLeaderboard } from "@/lib/leaderboard";
import { getPath } from "@/lib/path";
import { getReviewSummary } from "@/lib/review";
import { DailyGoalCard } from "@/components/hud/DailyGoalCard";
import { LeaderboardCard } from "@/components/hud/LeaderboardCard";
import { ReviewCard } from "@/components/hud/ReviewCard";
import { StatsBar } from "@/components/hud/StatsBar";
import { LessonCard } from "@/components/path/LessonCard";
import { card } from "@/components/styles";
import Link from "next/link";

// Header strip colour per unit, by position (white text: wine 7.8:1, blue 6.5:1).
const UNIT_COLOURS = ["bg-wine-600 border-wine-800", "bg-unit-blue border-unit-blue-dark"];

export const metadata: Metadata = { title: "Learn · Language Prep" };

export default function LearnPage() {
  return (
    <Suspense fallback={<PathSkeleton />}>
      <LearningPath />
    </Suspense>
  );
}

async function LearningPath() {
  const user = await getCurrentUser();
  if (!user?.courseId) {
    return <p className="text-stone-600">Your session has ended. Please log out and log in again.</p>;
  }
  const [path, summary, review, leaderboard] = await Promise.all([
    getPath({ id: user.id, courseId: user.courseId }),
    getProgressSummary(user),
    getReviewSummary(user.id),
    getLeaderboard(user),
  ]);
  if (!path) return <p className="text-stone-600">This course isn&apos;t available.</p>;

  const nextLessonId = path.units.flatMap((unit) => unit.lessons).find((lesson) => lesson.status === "unlocked")?.id;

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <div>
          <p className="text-base font-semibold text-stone-600">Hallo, {user.name}</p>
          <h1 className="text-3xl font-black text-wine-700">{path.course.name}</h1>
        </div>
        <StatsBar summary={summary} />
        <DailyGoalCard goal={summary.dailyGoal} />
        <ReviewCard {...review} />
        <LeaderboardCard you={leaderboard.you} />
        {canViewAdmin(user.role) && (
          <Link
            href="/admin"
            className={`${card} flex min-h-20 flex-col justify-center gap-2 p-6 transition hover:bg-stone-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600`}
          >
            <span className="font-display text-lg font-extrabold">Admin: lessons</span>
            <span className="text-base text-stone-600">
              {user.role === "ADMIN" ? "See, edit, preview and export every lesson." : "Read-only: see, preview and export every lesson."}
            </span>
          </Link>
        )}
      </div>

      {path.units.map((unit) => (
        <section key={unit.id} aria-labelledby={`unit-${unit.id}`}>
          <h2
            id={`unit-${unit.id}`}
            className={`mb-4 rounded-3xl border-b-4 px-6 py-4 text-white ${UNIT_COLOURS[(unit.order - 1) % UNIT_COLOURS.length]}`}
          >
            <span className="block font-display text-xs font-extrabold uppercase tracking-wider text-white/85">Unit {unit.order}</span>
            <span className="block font-display text-xl font-black">{unit.title}</span>
          </h2>
          <ol className="space-y-4">
            {unit.lessons.map((lesson) => (
              <li key={lesson.id}>
                <LessonCard lesson={lesson} isNext={lesson.id === nextLessonId} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function PathSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading your path">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-stone-200" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-3xl bg-stone-200" />
        ))}
      </div>
      <div className="h-28 animate-pulse rounded-3xl bg-stone-200" />
      <div className="h-20 animate-pulse rounded-3xl bg-stone-200" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-3xl bg-stone-200" />
      ))}
    </div>
  );
}
