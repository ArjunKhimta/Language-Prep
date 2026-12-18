import Link from "next/link";
import type { AdminExerciseStats } from "@/lib/api-types";
import { link } from "../styles";

// Small pieces shared by the admin pages.

/** Shown to the read-only demo admin on every admin page. */
export function ViewerNote() {
  return (
    <p className="rounded-2xl border-2 border-gold-500 bg-gold-50 p-4 text-base text-stone-900">
      You&apos;re the read-only demo admin: you can look at everything, preview and export, but not save changes.
    </p>
  );
}

/** "60% right of 5 answers · 2 in review", or "Not answered yet". */
export function statsText(stats: AdminExerciseStats): string {
  const parts = [
    stats.rightRate === null
      ? "Not answered yet"
      : `${Math.round(stats.rightRate * 100)}% right of ${stats.answered} ${stats.answered === 1 ? "answer" : "answers"}`,
  ];
  if (stats.inReview > 0) parts.push(`${stats.inReview} in review`);
  return parts.join(" · ");
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`${link} inline-flex min-h-12 items-center`}>
      ← {children}
    </Link>
  );
}
