import Link from "next/link";
import type { PathLesson } from "@/lib/path";
import { CheckIcon, EXERCISE_TYPE_LABELS, ExerciseTypeIcon, LockIcon, PlayIcon } from "./icons";

const STATUS_TEXT = { completed: "Completed", unlocked: "Ready to start", locked: "Locked" } as const;

export function LessonCard({ lesson, isNext }: { lesson: PathLesson; isNext: boolean }) {
  const locked = lesson.status === "locked";

  const body = (
    <>
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-full ${
          lesson.status === "completed"
            ? "bg-teal-600 text-white"
            : lesson.status === "unlocked"
              ? "bg-teal-50 text-teal-700 ring-2 ring-teal-600"
              : "bg-slate-200 text-slate-500"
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
        <span className="block font-semibold leading-snug">{lesson.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
          <span>{lesson.exerciseCount} exercises</span>
          <span className="flex items-center gap-1.5" aria-label={lesson.exerciseTypes.map((t) => EXERCISE_TYPE_LABELS[t]).join(", ")}>
            {lesson.exerciseTypes.map((type) => (
              <span key={type} title={EXERCISE_TYPE_LABELS[type]}>
                <ExerciseTypeIcon type={type} className="size-4" />
              </span>
            ))}
          </span>
        </span>
        <span className="sr-only">. {STATUS_TEXT[lesson.status]}</span>
      </span>

      {isNext && (
        <span className="shrink-0 rounded-full bg-teal-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          Start
        </span>
      )}
    </>
  );

  const cardClass = `flex min-h-20 w-full items-center gap-4 rounded-2xl bg-white px-4 py-3 ring-1 transition ${
    isNext ? "ring-2 ring-teal-600 shadow-md" : "ring-slate-200 shadow-sm"
  }`;

  if (locked) {
    return (
      <div aria-disabled="true" className={`${cardClass} cursor-not-allowed text-slate-500 opacity-75`}>
        {body}
      </div>
    );
  }

  return (
    <Link
      href={`/lesson/${lesson.id}`}
      className={`${cardClass} hover:ring-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600`}
    >
      {body}
    </Link>
  );
}
