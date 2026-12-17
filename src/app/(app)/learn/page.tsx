import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getPath } from "@/lib/path";
import { LessonCard } from "@/components/path/LessonCard";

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
    return <p className="text-slate-600">Your session has ended. Please log out and log in again.</p>;
  }
  const path = await getPath({ id: user.id, courseId: user.courseId });
  if (!path) return <p className="text-slate-600">This course isn&apos;t available.</p>;

  const nextLessonId = path.units.flatMap((unit) => unit.lessons).find((lesson) => lesson.status === "unlocked")?.id;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-medium text-slate-500">Hallo, {user.name}</p>
        <h1 className="text-2xl font-bold">{path.course.name}</h1>
      </div>

      {path.units.map((unit) => (
        <section key={unit.id} aria-labelledby={`unit-${unit.id}`}>
          <h2 id={`unit-${unit.id}`} className="mb-3">
            <span className="block text-xs font-bold uppercase tracking-wider text-teal-700">Unit {unit.order}</span>
            <span className="block text-lg font-bold">{unit.title}</span>
          </h2>
          <ol className="space-y-3">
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
    <div className="space-y-3" aria-busy="true" aria-label="Loading your path">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200" />
      ))}
    </div>
  );
}
