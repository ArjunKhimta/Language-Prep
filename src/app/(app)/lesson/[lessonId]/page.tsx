import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { findLesson, getPath } from "@/lib/path";
import { LessonStart } from "@/components/lesson/LessonStart";
import { EXERCISE_TYPE_LABELS, LockIcon } from "@/components/path/icons";
import { secondaryButton } from "@/components/styles";

export const metadata: Metadata = { title: "Lesson · Language Prep" };

// Checks the lesson on the server. A locked lesson shows a message instead of
// the lesson, and the start endpoint refuses it too. Start opens the player.
export default function LessonPage({ params }: PageProps<"/lesson/[lessonId]">) {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" />}>
      <LessonIntro params={params} />
    </Suspense>
  );
}

async function LessonIntro({ params }: { params: PageProps<"/lesson/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  const user = await getCurrentUser();
  if (!user?.courseId) {
    return <p className="text-slate-600">Your session has ended. Please log out and log in again.</p>;
  }
  const path = await getPath({ id: user.id, courseId: user.courseId });
  const lesson = path ? findLesson(path, lessonId) : null;
  if (!lesson) notFound();

  if (lesson.status === "locked") {
    return (
      <section className="rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
        <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-slate-200 text-slate-500">
          <LockIcon className="size-7" />
        </span>
        <h1 className="text-xl font-bold">This lesson is locked</h1>
        <p className="mt-2 text-slate-600">
          Finish the lesson before “{lesson.title}” to unlock it.
        </p>
        <Link href="/learn" className={`${secondaryButton} mt-6 w-full`}>
          Back to path
        </Link>
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-bold uppercase tracking-wider text-teal-700">{lesson.unitTitle}</p>
      <h1 className="mt-1 text-2xl font-bold">{lesson.title}</h1>
      <p className="mt-2 text-slate-600">
        {lesson.exerciseCount} exercises: {lesson.exerciseTypes.map((t) => EXERCISE_TYPE_LABELS[t].toLowerCase()).join(", ")}.
      </p>
      {lesson.status === "completed" && (
        <p className="mt-2 text-sm text-slate-500">You&apos;ve completed this lesson. Play it again for more XP.</p>
      )}
      <LessonStart lessonId={lesson.id} />
      <Link href="/learn" className={`${secondaryButton} mt-3 w-full`}>
        Back to path
      </Link>
    </section>
  );
}
