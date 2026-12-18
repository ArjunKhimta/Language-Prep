import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { formatWait } from "@/lib/client-api";
import { getProgressSummary } from "@/lib/me";
import { getReviewSummary } from "@/lib/review";
import { StatsBar } from "@/components/hud/StatsBar";
import { ReviewStart } from "@/components/review/ReviewStart";
import { PaperShapes } from "@/components/decor/PaperShapes";
import { card, eyebrow, secondaryButton } from "@/components/styles";

export const metadata: Metadata = { title: "Review · Language Prep" };

// Review practice (DECISIONS.md §9). Always open, even at 0 hearts: it's how
// hearts are earned back (§8).
export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="h-56 animate-pulse rounded-[1.75rem] bg-stone-200" aria-busy="true" />}>
      <ReviewIntro />
    </Suspense>
  );
}

async function ReviewIntro() {
  const user = await getCurrentUser();
  if (!user?.courseId) {
    return <p className="text-stone-600">Your session has ended. Please log out and log in again.</p>;
  }
  const [summary, review] = await Promise.all([getProgressSummary(user), getReviewSummary(user.id)]);
  const empty = review.dueCount === 0;

  return (
    <div className="space-y-6">
      <StatsBar summary={summary} />
      {/* Only the empty states get `isolate` (for the paper shapes): the review player renders inside this card. */}
      <section className={`${card} p-6 sm:p-8 ${empty ? "relative isolate overflow-hidden pt-16 text-center sm:pt-16" : ""}`}>
        {/* Paper shapes on the empty states only; the practice screens stay calm. */}
        {empty && <PaperShapes placement="panel" />}
        <p className={eyebrow}>Review</p>
        {review.dueCount > 0 ? (
          <>
            <h1 className="mt-2 text-3xl font-black text-wine-700">
              {review.dueCount} {review.dueCount === 1 ? "mistake" : "mistakes"} to practise
            </h1>
            <p className="mt-2 text-stone-600">
              Each right answer earns 1 XP and gives back a heart. Review never costs hearts.
            </p>
            <ReviewStart dueCount={review.dueCount} />
          </>
        ) : review.totalCount > 0 ? (
          <>
            <h1 className="mt-2 text-3xl font-black text-wine-700">All caught up!</h1>
            <p className="mt-2 text-stone-600">
              {review.nextDueAt
                ? `Your next review is due ${formatWait(review.nextDueAt)}. Words come back further apart each time you get them right.`
                : "Nothing is due right now."}
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-2 text-3xl font-black text-wine-700">Nothing to review yet</h1>
            <p className="mt-2 text-stone-600">Mistakes from your lessons land here, so you can practise them later.</p>
          </>
        )}
        <Link href="/learn" className={`${secondaryButton} mt-6 w-full`}>
          Back to path
        </Link>
      </section>
    </div>
  );
}
