import Link from "next/link";
import type { PathLesson } from "@/lib/path";
import { CheckIcon, EXERCISE_TYPE_LABELS, EXERCISE_TYPE_TINTS, ExerciseTypeIcon, LockIcon, PlayIcon } from "./icons";

const STATUS_TEXT = { completed: "Completed", unlocked: "Ready to start", locked: "Locked" } as const;

// A chunky tile on the path (.btn-3d presses down when tapped). The next lesson
// has a gold ring, completed ones a solid gold check, locked ones are flat grey.
export function LessonCard({ lesson, isNext }: { lesson: PathLesson; isNext: boolean }) {
  const locked = lesson.status === "locked";

  const body = (
    <>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-full ${
          lesson.status === "completed"
            ? "bg-gold-500 text-wine-900"
            : lesson.status === "unlocked"
              ? "bg-white text-gold-700 ring-3 ring-gold-500"
              : "bg-stone-200 text-stone-500"
        }`}
      >
        {lesson.status === "completed" ? (
          <CheckIcon className="size-6" />
        ) : lesson.status === "unlocked" ? (
          <PlayIcon className="size-5 translate-x-0.5" />
        ) : (
          <LockIcon className="size-5" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold leading-snug">{lesson.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
          <span>{lesson.exerciseCount} exercises</span>
          <span className="flex items-center gap-1.5" aria-label={lesson.exerciseTypes.map((t) => EXERCISE_TYPE_LABELS[t]).join(", ")}>
            {lesson.exerciseTypes.map((type) => (
              <span key={type} title={EXERCISE_TYPE_LABELS[type]} className={`rounded-md p-1 ${EXERCISE_TYPE_TINTS[type]}`}>
                <ExerciseTypeIcon type={type} className="size-4" />
              </span>
            ))}
          </span>
        </span>
        <span className="sr-only">. {STATUS_TEXT[lesson.status]}</span>
      </span>

      {isNext && (
        <span className="shrink-0 rounded-full bg-wine-600 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wide text-white">
          Start
        </span>
      )}
    </>
  );

  const base = "flex min-h-20 w-full items-center gap-4 rounded-2xl border-2 px-4 py-3";

  if (locked) {
    return (
      <div aria-disabled="true" className={`${base} cursor-not-allowed border-stone-200 bg-stone-100 text-stone-500`}>
        {body}
      </div>
    );
  }

  const look = isNext
    ? "border-gold-500 bg-gold-50 [--btn-edge:var(--color-gold-600)] hover:bg-gold-100"
    : "border-stone-200 bg-white [--btn-edge:var(--color-stone-200)] hover:border-wine-200";

  return (
    <Link
      href={`/lesson/${lesson.id}`}
      className={`btn-3d ${base} ${look} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600`}
    >
      {body}
    </Link>
  );
}
