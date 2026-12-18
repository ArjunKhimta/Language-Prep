import type { DailyXpGoal } from "@/lib/goals";

// A soft colour and a small icon per daily goal on the onboarding cards.
// UI styling only. Card text is the -800 shade on the -50 tint, at full
// opacity: checked in tests/palette.test.ts.

type IconProps = { className?: string };

function Svg({
  className,
  children,
}: IconProps & { children: React.ReactNode }) {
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

function CupIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 9h11v5a5 5 0 01-5 5h-1a5 5 0 01-5-5V9z" />
      <path d="M16 10.5h1.5a2.5 2.5 0 010 5H16" />
      <path d="M8.5 3.5c0 1 1 1.5 1 2.5M12 3.5c0 1 1 1.5 1 2.5" />
    </Svg>
  );
}

function CalendarIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M8 3v4M16 3v4M4 10h16" />
      <path d="M9 15l2 2 4-4" />
    </Svg>
  );
}

function TargetIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </Svg>
  );
}

function FlameIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.4-5.4 3.6-8 .3 1.9 1.2 3.1 2.3 3.6C11.6 7 13 4.4 14.9 3c-.2 2.8 3.6 5.5 3.6 11.4 0 3.9-2.6 6.6-6.5 6.6z" />
      <path d="M12 21c-1.5 0-2.5-1-2.5-2.5 0-1.8 1.5-2.6 2.5-4.5 1 1.9 2.5 2.7 2.5 4.5 0 1.5-1 2.5-2.5 2.5z" />
    </Svg>
  );
}

type GoalLook = {
  card: string;
  border: string;
  edge: string;
  icon: string;
  Icon: (p: IconProps) => React.ReactNode;
};

export const GOAL_LOOKS: Record<DailyXpGoal, GoalLook> = {
  10: {
    card: "bg-indigo-50 text-indigo-800",
    border: "border-indigo-100",
    edge: "[--btn-edge:var(--color-indigo-200)]",
    icon: "text-indigo-700",
    Icon: CupIcon,
  },
  20: {
    card: "bg-teal-50 text-teal-800",
    border: "border-teal-100",
    edge: "[--btn-edge:var(--color-teal-200)]",
    icon: "text-teal-700",
    Icon: CalendarIcon,
  },
  30: {
    card: "bg-orange-50 text-orange-800",
    border: "border-orange-100",
    edge: "[--btn-edge:var(--color-orange-200)]",
    icon: "text-orange-700",
    Icon: TargetIcon,
  },
  50: {
    card: "bg-rose-50 text-rose-800",
    border: "border-rose-100",
    edge: "[--btn-edge:var(--color-rose-200)]",
    icon: "text-rose-700",
    Icon: FlameIcon,
  },
};
