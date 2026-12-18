import { formatWait } from "@/lib/client-api";
import type { ProgressSummary } from "@/lib/me";
import { HeartIcon } from "../lesson/TopBar";
import { BoltIcon, FlameIcon } from "./icons";

// Streak, XP total and hearts, worked out on the server (src/lib/me.ts).
// Three pills that fit side by side at 375 px.
export function StatsBar({ summary, now = new Date() }: { summary: ProgressSummary; now?: Date }) {
  const { streak, hearts, totalXp } = summary;
  const heartsFull = hearts.current >= hearts.max;

  return (
    <div className="grid grid-cols-3 gap-2">
      <Pill
        label={
          streak.activeToday
            ? `${streak.current}-day streak, done for today`
            : streak.current > 0
              ? `${streak.current}-day streak. Do a lesson today to keep it`
              : "No streak yet. Do a lesson today to start one"
        }
        icon={<FlameIcon className={`size-6 ${streak.activeToday ? "text-gold-500" : "text-stone-300"}`} />}
        value={streak.current}
        sub={streak.activeToday ? "streak" : streak.current > 0 ? "do 1 today" : "start today"}
      />
      <Pill label={`${totalXp} XP in total`} icon={<BoltIcon className="size-6 text-gold-500" />} value={totalXp} sub="total XP" />
      <Pill
        label={
          heartsFull
            ? `${hearts.current} of ${hearts.max} hearts`
            : `${hearts.current} of ${hearts.max} hearts. Next heart ${hearts.nextHeartAt ? formatWait(hearts.nextHeartAt, now) : "soon"}`
        }
        icon={<HeartIcon className={`size-6 ${hearts.current > 0 ? "text-wine-600" : "text-stone-300"}`} />}
        value={hearts.current}
        sub={heartsFull ? "hearts" : hearts.nextHeartAt ? formatWait(hearts.nextHeartAt, now).replace(/^in /, "") : "hearts"}
      />
    </div>
  );
}

function Pill({ label, icon, value, sub }: { label: string; icon: React.ReactNode; value: number; sub: string }) {
  return (
    <div className="flex min-h-16 items-center gap-1.5 rounded-2xl border-2 border-stone-200 bg-white px-2 py-2 sm:gap-2 sm:px-3 [&>svg]:size-5 sm:[&>svg]:size-6">
      {icon}
      <p className="min-w-0">
        <span className="sr-only">{label}</span>
        <span aria-hidden="true" className="block font-display text-xl font-black leading-tight">
          {value}
        </span>
        <span aria-hidden="true" className="block text-xs leading-tight text-stone-500">
          {sub}
        </span>
      </p>
    </div>
  );
}
