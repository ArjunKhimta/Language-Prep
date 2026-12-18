import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminUser } from "@/lib/admin/access";
import { getAdminOverview } from "@/lib/admin/content";
import { EMPTY_STATS, mostMissed } from "@/lib/admin/stats";
import type { ExerciseTypeName } from "@/lib/content/schema";
import { BackLink, statsText, ViewerNote } from "@/components/admin/AdminParts";
import { TypeIcon, TypeLabel } from "@/components/exercise-types";
import { card, eyebrow, link } from "@/components/styles";

// Admin overview: every unit and lesson, and the exercises learners miss most.
export default function AdminPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[1.75rem] bg-stone-200" aria-busy="true" aria-label="Loading lessons" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const user = await getAdminUser();
  if (!user) notFound();
  const { courses, stats } = await getAdminOverview();
  const exercises = courses.flatMap((c) => c.units.flatMap((u) => u.lessons.flatMap((l) => l.exercises.map((e) => ({ ...e, lessonTitle: l.title, lessonId: l.id })))));
  const missed = mostMissed(exercises, stats);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <BackLink href="/learn">Back to the app</BackLink>
        <div>
          <p className={eyebrow}>Admin</p>
          <h1 className="mt-2 text-3xl font-black text-wine-700">Lessons</h1>
          <p className="mt-2 text-stone-600">Every lesson as learners get it, with answers, a preview and how each exercise is doing.</p>
        </div>
        {user.role === "ADMIN_VIEWER" && <ViewerNote />}
      </div>

      <section className={`${card} p-6`} aria-labelledby="missed-title">
        <h2 id="missed-title" className="text-xl text-stone-900">
          Most missed
        </h2>
        {missed.length === 0 ? (
          <p className="mt-2 text-stone-600">No wrong answers yet.</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {missed.map(({ exercise, stats: s }) => (
              <li key={exercise.id} className="flex items-start gap-4">
                <TypeIcon type={exercise.type as ExerciseTypeName} className="mt-2 shrink-0" />
                <div className="min-w-0">
                  <Link href={`/admin/lessons/${exercise.lessonId}#${exercise.id}`} className={`${link} inline-flex min-h-12 items-center`}>
                    {exercise.prompt}
                  </Link>
                  <p className="text-base text-stone-600">
                    {exercise.lessonTitle} · {statsText(s)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {courses.map((course) => (
        <div key={course.id} className="space-y-8">
          {courses.length > 1 && <h2 className="text-2xl text-stone-900">{course.name}</h2>}
          {course.units.map((unit) => (
            <section key={unit.id} aria-labelledby={`admin-unit-${unit.id}`}>
              <h2 id={`admin-unit-${unit.id}`} className="mb-4 rounded-3xl border-b-4 border-wine-800 bg-wine-600 px-6 py-4 text-white">
                <span className="block font-display text-xs font-extrabold uppercase tracking-wider text-white/85">Unit {unit.order}</span>
                <span className="block font-display text-xl font-black">{unit.title}</span>
              </h2>
              <ol className="space-y-4">
                {unit.lessons.map((lesson) => {
                  const answered = lesson.exercises.reduce((n, e) => n + (stats.get(e.id) ?? EMPTY_STATS).answered, 0);
                  const right = lesson.exercises.reduce((n, e) => n + (stats.get(e.id) ?? EMPTY_STATS).correct, 0);
                  const types = [...new Set(lesson.exercises.map((e) => e.type as ExerciseTypeName))];
                  return (
                    <li key={lesson.id}>
                      <Link
                        href={`/admin/lessons/${lesson.id}`}
                        className={`${card} flex min-h-20 flex-col gap-2 p-6 transition hover:bg-stone-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600`}
                      >
                        <span className="font-display text-lg font-extrabold text-stone-900">
                          {lesson.order}. {lesson.title}
                        </span>
                        <span className="text-base text-stone-600">
                          {lesson.exercises.length} exercises · {lesson._count.progress} {lesson._count.progress === 1 ? "completion" : "completions"}
                          {answered > 0 && ` · ${Math.round((right / answered) * 100)}% of answers right`}
                        </span>
                        <span className="flex flex-wrap gap-2">
                          {types.map((type) => (
                            <TypeLabel key={type} type={type} />
                          ))}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}
