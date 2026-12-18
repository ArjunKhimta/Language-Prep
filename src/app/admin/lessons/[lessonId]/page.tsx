import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAdminUser } from "@/lib/admin/access";
import { canEditContent } from "@/lib/admin/roles";
import { getAdminLesson } from "@/lib/admin/content";
import { EMPTY_STATS } from "@/lib/admin/stats";
import { learnSchema, type ExerciseTypeName } from "@/lib/content/schema";
import { toClientExercise } from "@/lib/exercises";
import { BackLink, statsText, ViewerNote } from "@/components/admin/AdminParts";
import { ExerciseDetails } from "@/components/admin/ExerciseDetails";
import { ExerciseEditor } from "@/components/admin/ExerciseEditor";
import { LessonSettingsForm } from "@/components/admin/LessonSettingsForm";
import { ExercisePreview } from "@/components/admin/ExercisePreview";
import { TypeLabel } from "@/components/exercise-types";
import { card, eyebrow, secondaryButton } from "@/components/styles";

// One lesson in full for admins: the Learn step, every exercise with its
// answers and stats, a preview as learners see it, and Export JSON.
export default function AdminLessonPage({ params }: PageProps<"/admin/lessons/[lessonId]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-[1.75rem] bg-stone-200" aria-busy="true" aria-label="Loading the lesson" />}>
      <LessonView params={params} />
    </Suspense>
  );
}

async function LessonView({ params }: { params: PageProps<"/admin/lessons/[lessonId]">["params"] }) {
  const { lessonId } = await params;
  const user = await getAdminUser();
  if (!user) notFound();
  const found = await getAdminLesson(lessonId);
  if (!found) notFound();
  const { lesson, stats } = found;
  const learn = learnSchema.safeParse(lesson.learn);
  const canEdit = canEditContent(user.role);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <BackLink href="/admin">All lessons</BackLink>
        <div>
          <p className={eyebrow}>
            Unit {lesson.unit.order} · {lesson.unit.title}
          </p>
          <h1 className="mt-2 text-3xl font-black text-wine-700">{lesson.title}</h1>
          <p className="mt-2 text-stone-600">
            {lesson.exercises.length} exercises · {lesson.xpReward} XP for completing it · {lesson._count.progress}{" "}
            {lesson._count.progress === 1 ? "completion" : "completions"}
          </p>
        </div>
        {user.role === "ADMIN_VIEWER" && <ViewerNote />}
      </div>

      {canEdit && (
        <section className={`${card} p-6`} aria-labelledby="settings-title">
          <h2 id="settings-title" className="text-xl text-stone-900">
            Title and XP
          </h2>
          <p className="mt-2 text-stone-600">Saved edits go live for learners at once. Export JSON afterwards to keep them.</p>
          <LessonSettingsForm lessonId={lesson.id} title={lesson.title} xpReward={lesson.xpReward} />
        </section>
      )}

      <section className={`${card} p-6`} aria-labelledby="export-title">
        <h2 id="export-title" className="text-xl text-stone-900">
          Export JSON
        </h2>
        <p className="mt-2 text-stone-600">
          Downloads this lesson as it is now, in the format of the files in <code>content/de/lessons/</code>. Those files are
          the source of truth: save it over this lesson&apos;s file (id <code>{lesson.id}</code>) and commit it, because
          re-running the seed loads the files again.
        </p>
        <a href={`/api/admin/lessons/${lesson.id}/export`} download={`${lesson.id}.json`} className={`${secondaryButton} mt-4 w-full sm:w-auto`}>
          Export JSON
        </a>
      </section>

      <section className={`${card} p-6`} aria-labelledby="learn-title">
        <h2 id="learn-title" className="text-xl text-stone-900">
          Learn step
        </h2>
        {learn.success ? (
          <>
            <ul className="mt-4 space-y-2">
              {learn.data.cards.map((c, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                  {c.article && <span className="rounded-md bg-wine-50 px-2 py-1 text-sm font-bold text-wine-700">{c.article}</span>}
                  <span lang="de" className="font-bold text-stone-900">
                    {c.de}
                  </span>
                  <span className="text-stone-600">
                    {c.en}
                    {c.plural && ` · plural: die ${c.plural}`}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-2xl bg-stone-100 p-4">
              <p className="font-bold text-stone-900">Tip: {learn.data.tip.title}</p>
              <p className="mt-2 text-stone-800">{learn.data.tip.body}</p>
              {learn.data.tip.example && (
                <p className="mt-2 text-stone-600">
                  <span lang="de" className="font-bold text-stone-900">
                    {learn.data.tip.example.de}
                  </span>{" "}
                  · {learn.data.tip.example.en}
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="mt-2 text-stone-600">This lesson has no Learn step, so it starts on the exercises.</p>
        )}
        <p className="mt-4 text-base text-stone-600">
          The Learn step is edited only in the lesson&apos;s JSON file in <code>content/de/lessons/</code>, then loaded with the seed.
        </p>
      </section>

      <section aria-labelledby="exercises-title" className="space-y-4">
        <h2 id="exercises-title" className="text-2xl text-stone-900">
          Exercises
        </h2>
        <ol className="space-y-4">
          {lesson.exercises.map((exercise) => {
            const type = exercise.type as ExerciseTypeName;
            const stored = { id: exercise.id, order: exercise.order, prompt: exercise.prompt, type, data: exercise.data };
            return (
              <li key={exercise.id} id={exercise.id} className={`${card} scroll-mt-24 p-6`}>
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-extrabold uppercase tracking-wider text-stone-600">Exercise {exercise.order}</span>
                  <TypeLabel type={type} />
                </p>
                <h3 className="mt-4 text-xl text-stone-900">{exercise.prompt}</h3>
                <div className="mt-4">
                  <ExerciseDetails type={type} data={exercise.data} />
                </div>
                <p className="mt-4 text-base text-stone-600">{statsText(stats.get(exercise.id) ?? EMPTY_STATS)}</p>
                <ExercisePreview exercise={toClientExercise(stored)} />
                {canEdit && <ExerciseEditor mode="edit" exerciseId={exercise.id} type={type} prompt={exercise.prompt} data={exercise.data} />}
              </li>
            );
          })}
        </ol>
        {canEdit && (
          <div className={`${card} p-6`}>
            <h3 className="text-xl text-stone-900">New exercise</h3>
            <p className="mt-2 text-stone-600">Goes at the end of the lesson. Saving runs the same content checks as the seed, and any problem shows next to its field.</p>
            <ExerciseEditor mode="add" lessonId={lesson.id} />
          </div>
        )}
      </section>
    </div>
  );
}
