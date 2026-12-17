// The daily goal progress bar. No hooks, so it works in server and client
// components. Given `fromPercent`, it fills from there to `percent` once
// (CSS animation in globals.css, off with reduced motion), so the learner
// sees today's XP go in.

type Props = {
  percent: number;
  met: boolean;
  fromPercent?: number;
  /** Wait before filling, to come after other animations. Default 400 ms. */
  delayMs?: number;
  label: string;
};

export function GoalBar({ percent, met, fromPercent, delayMs, label }: Props) {
  const style = {
    "--goal-from": `${fromPercent ?? percent}%`,
    "--goal-to": `${percent}%`,
    ...(delayMs !== undefined && { "--goal-delay": `${delayMs}ms` }),
  } as React.CSSProperties;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-4 w-full overflow-hidden rounded-full bg-stone-200"
    >
      <div
        style={style}
        className={`goal-fill relative h-full overflow-hidden rounded-full ${met ? "bg-green-500" : "bg-gold-500"} ${fromPercent !== undefined ? "goal-fill-animate" : ""}`}
      >
        <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/40" aria-hidden="true" />
      </div>
    </div>
  );
}
