import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { formatWait } from "@/lib/client-api";
import { getProgressSummary } from "@/lib/me";
import { getReviewSummary } from "@/lib/review";
import { findLesson, getPath, lockedMessage } from "@/lib/path";
import { StatsBar } from "@/components/hud/StatsBar";
import { LessonStart } from "@/components/lesson/LessonStart";
import { HeartIcon } from "@/components/lesson/TopBar";
import { TypeLabel } from "@/components/exercise-types";
import { LockIcon } from "@/components/path/icons";
import { card, eyebrow, primaryButton, secondaryButton } from "@/components/styles";

export const metadata: Metadata = { title: "Lesson · Language Prep" };

// Checks the lesson on the server. A locked lesson shows a message instead of
// the lesson, and the start endpoint refuses it too. Start opens the player.
export default function LessonPage({ params }: PageProps<"/lesson/[lessonId]">) {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-stone-200" aria-busy="true" />}>
      <LessonIntro params={params} />
    </Suspense>
  );
}

async function LessonIntro({ params }: { params: PageProps<"/lesson/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  const user = await getCurrentUser();
  if (!user?.courseId) {
    return <p className="text-stone-600">Your session has ended. Please log out and log in again.</p>;
  }
  const [path, summary, review] = await Promise.all([
    getPath({ id: user.id, courseId: user.courseId }),
    getProgressSummary(user),
    getReviewSummary(user.id),
  ]);
  const lesson = path ? findLesson(path, lessonId) : null;
  if (!lesson) notFound();
  const outOfHearts = summary.hearts.current === 0;

  if (lesson.status === "locked") {
    return (
      <section className={`${card} p-6 text-center sm:p-8`}>
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-stone-200 text-stone-600">
          <LockIcon className="size-7" />
        </span>
        <h1 className="text-2xl">This lesson is locked</h1>
        <p className="mt-2 text-stone-600">
          {lockedMessage(lesson)} Then “{lesson.title}” opens.
        </p>
        <Link href="/learn" className={`${secondaryButton} mt-6 w-full`}>
          Back to path
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <StatsBar summary={summary} />
      <section className={`${card} p-6 sm:p-8`}>
        <p className={eyebrow}>{lesson.unitTitle}</p>
        <h1 className="mt-2 text-3xl font-black text-wine-700">{lesson.title}</h1>
        {lesson.newWordCount > 0 && (
          <p className="mt-2 text-stone-600">
            Starts with {lesson.newWordCount} new words, a tip and a quick match.
          </p>
        )}
        <p className="mt-2 text-stone-600">{lesson.exerciseCount} exercises of these types:</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {lesson.exerciseTypes.map((type) => (
            <li key={type}>
              <TypeLabel type={type} />
            </li>
          ))}
        </ul>
        {lesson.status === "completed" && (
          <p className="mt-4 text-base text-stone-600">You&apos;ve completed this lesson. Play it again for more XP.</p>
        )}
        {outOfHearts ? (
          <>
            <div className="mt-6 flex items-start gap-4 rounded-3xl bg-wine-50 p-6">
              <HeartIcon className="size-7 shrink-0 text-wine-300" />
              <div>
                <p className="font-display text-lg font-extrabold text-wine-900">You&apos;re out of hearts</p>
                <p className="mt-2 text-base text-wine-800">
                  A heart comes back every 4 hours.
                  {summary.hearts.nextHeartAt && ` Your next one arrives ${formatWait(summary.hearts.nextHeartAt)}.`}
                </p>
              </div>
            </div>
            {review.dueCount > 0 ? (
              // Review is how hearts come back (DECISIONS.md §8), so it's the main action here.
              <Link href="/review" className={`${primaryButton} mt-4`}>
                Review to earn hearts
              </Link>
            ) : (
              <button type="button" disabled className={`${primaryButton} mt-4`}>
                Start lesson
              </button>
            )}
          </>
        ) : (
          <LessonStart lessonId={lesson.id} />
        )}
        <Link href="/learn" className={`${secondaryButton} mt-4 w-full`}>
          Back to path
        </Link>
      </section>
    </div>
  );
}
