import Link from "next/link";
import type { PathLesson } from "@/lib/path";
import { TYPE_STYLES, TypeIcon } from "../exercise-types";
import { card } from "../styles";
import { CheckIcon, LockIcon, PlayIcon } from "./icons";

const STATUS_TEXT = { completed: "Completed", unlocked: "Ready to start", locked: "Locked" } as const;

// A soft card on the path. The current lesson is the one action: a gold card
// with a gold-ringed play button, a Start badge and the chunky press-down
// edge. Completed lessons get a solid gold check (a reward, so gold is fine
// there), and locked ones are flat grey.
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
              : "bg-stone-200 text-stone-600"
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
        <span className={`mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm ${locked ? "text-stone-600" : "text-stone-500"}`}>
          <span>{lesson.exerciseCount} exercises</span>
          <span className="flex items-center gap-1" aria-label={lesson.exerciseTypes.map((t) => TYPE_STYLES[t].label).join(", ")}>
            {lesson.exerciseTypes.map((type) => (
              <TypeIcon key={type} type={type} className={locked ? "opacity-70" : ""} />
            ))}
          </span>
        </span>
        <span className="sr-only">. {STATUS_TEXT[lesson.status]}</span>
      </span>

      {isNext && (
        <span className="shrink-0 rounded-full bg-gold-500 px-4 py-1 font-display text-xs font-extrabold uppercase tracking-wide text-wine-900">
          Start
        </span>
      )}
    </>
  );

  const base = "flex min-h-24 w-full items-center gap-4 rounded-3xl p-6";

  if (locked) {
    return (
      <div aria-disabled="true" className={`${base} cursor-not-allowed bg-stone-100 text-stone-600`}>
        {body}
      </div>
    );
  }

  const focus = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600";

  if (isNext) {
    return (
      <Link
        href={`/lesson/${lesson.id}`}
        className={`btn-3d ${base} border-2 border-gold-500 bg-gold-50 [--btn-edge:var(--color-gold-600)] hover:bg-gold-100 ${focus}`}
      >
        {body}
      </Link>
    );
  }

  return (
    <Link
      href={`/lesson/${lesson.id}`}
      className={`${base} ${card} transition hover:bg-stone-50 motion-safe:active:scale-[0.99] ${focus}`}
    >
      {body}
    </Link>
  );
}
