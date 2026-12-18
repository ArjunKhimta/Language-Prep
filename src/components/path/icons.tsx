import type { ExerciseTypeName } from "@/lib/content/schema";

// Inline SVG icons (Heroicons-style outlines, drawn for this app). UI only: no lesson content here.

type IconProps = { className?: string };

function Svg({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 5.5v13l10-6.5-10-6.5z" fill="currentColor" />
    </Svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </Svg>
  );
}

export const EXERCISE_TYPE_LABELS: Record<ExerciseTypeName, string> = {
  MULTIPLE_CHOICE: "Multiple choice",
  WORD_BANK: "Word bank",
  FILL_BLANK: "Fill in the blank",
  LISTENING: "Listening",
};

/** A soft tint per exercise type for its icon chip. Icon colour on its tint is 5.6:1 or more. */
export const EXERCISE_TYPE_TINTS: Record<ExerciseTypeName, string> = {
  MULTIPLE_CHOICE: "bg-violet-50 text-violet-700",
  WORD_BANK: "bg-sky-50 text-sky-700",
  FILL_BLANK: "bg-pink-50 text-pink-700",
  LISTENING: "bg-cyan-50 text-cyan-800",
};

export function ExerciseTypeIcon({ type, className }: IconProps & { type: ExerciseTypeName }) {
  switch (type) {
    case "MULTIPLE_CHOICE":
      return (
        <Svg className={className}>
          <circle cx="6" cy="7" r="1.5" />
          <circle cx="6" cy="17" r="1.5" />
          <path d="M10.5 7H19M10.5 17H19" />
        </Svg>
      );
    case "WORD_BANK":
      return (
        <Svg className={className}>
          <rect x="3" y="5" width="8" height="6" rx="1.5" />
          <rect x="13" y="5" width="8" height="6" rx="1.5" />
          <rect x="7" y="14" width="10" height="6" rx="1.5" />
        </Svg>
      );
    case "FILL_BLANK":
      return (
        <Svg className={className}>
          <path d="M4 18h5M15 18h5" />
          <path d="M10.5 18h3" strokeDasharray="1 2" />
          <path d="M12 4v9M9.5 4h5M9.5 13h5" />
        </Svg>
      );
    case "LISTENING":
      return (
        <Svg className={className}>
          <path d="M5 9.5h3l4.5-4v13L8 14.5H5z" />
          <path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" />
        </Svg>
      );
  }
}
