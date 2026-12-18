import type { ExerciseTypeName } from "@/lib/content/schema";
import { ExerciseTypeIcon } from "./path/icons";

// Each exercise type has its own soft colour, used wherever the type shows up:
// the icons on lesson cards, the lesson intro, and the label above every
// exercise in lessons and review. Text is the -800 shade on the -50 tint,
// 7:1 or more (tests/palette.test.ts). UI styling only, no lesson content.

type TypeStyle = { label: string; tint: string };

export const TYPE_STYLES: Record<ExerciseTypeName, TypeStyle> = {
  MULTIPLE_CHOICE: { label: "Multiple choice", tint: "bg-violet-50 text-violet-800" },
  WORD_BANK: { label: "Word bank", tint: "bg-sky-50 text-sky-800" },
  FILL_BLANK: { label: "Fill in the blank", tint: "bg-pink-50 text-pink-800" },
  LISTENING: { label: "Listening", tint: "bg-cyan-50 text-cyan-800" },
  SPEAKING: { label: "Speaking", tint: "bg-fuchsia-50 text-fuchsia-800" },
};

/** Just the coloured icon tile, for the lesson cards. */
export function TypeIcon({ type, className = "" }: { type: ExerciseTypeName; className?: string }) {
  return (
    <span title={TYPE_STYLES[type].label} className={`inline-flex rounded-lg p-1 ${TYPE_STYLES[type].tint} ${className}`}>
      <ExerciseTypeIcon type={type} className="size-4" />
    </span>
  );
}

/** A small chip with the icon and the type's name, such as "Listening". */
export function TypeLabel({ type, className = "" }: { type: ExerciseTypeName; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full py-1 pr-4 pl-2 font-display text-sm font-extrabold ${TYPE_STYLES[type].tint} ${className}`}
    >
      <ExerciseTypeIcon type={type} className="size-4" />
      {TYPE_STYLES[type].label}
    </span>
  );
}
