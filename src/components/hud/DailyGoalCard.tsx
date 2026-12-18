import type { ProgressSummary } from "@/lib/me";
import { card } from "../styles";
import { GoalBar } from "./GoalBar";
import { CheckIcon } from "../path/icons";
import { TargetIcon } from "./icons";

// Today's XP against the daily goal, in the user's own time zone.
export function DailyGoalCard({ goal }: { goal: ProgressSummary["dailyGoal"] }) {
  const left = Math.max(0, goal.goal - goal.todayXp);

  return (
    <section
      aria-labelledby="daily-goal-title"
      className={`${card} p-6 ${goal.met ? "bg-green-50! ring-2 ring-green-200" : ""}`}
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="daily-goal-title" className="flex items-center gap-2 text-lg">
          {goal.met ? (
            <span className="flex size-6 items-center justify-center rounded-full bg-green-600 text-white">
              <CheckIcon className="size-4" />
            </span>
          ) : (
            <TargetIcon className="size-6 text-wine-600" />
          )}
          {goal.met ? "Daily goal met" : "Daily goal"}
        </h2>
        <p className="text-base font-bold text-stone-700">
          {goal.todayXp} / {goal.goal} XP
        </p>
      </div>
      <GoalBar percent={goal.percent} met={goal.met} label="Daily goal progress" />
      <p className="mt-4 text-base text-stone-600">
        {goal.met ? "Great work today. Extra lessons still earn XP." : `${left} XP to go today.`}
      </p>
    </section>
  );
}
