"use client";

import { useState } from "react";
import { DAILY_XP_GOALS, GOAL_LABELS, type DailyXpGoal } from "@/lib/goals";
import { GOAL_LOOKS } from "./goal-looks";
import { primaryButton, secondaryButton, tile } from "./styles";

type Course = { id: string; name: string; languageCode: string; isAvailable: boolean };

export function OnboardingForm({ courses }: { courses: Course[] }) {
  const [step, setStep] = useState<1 | 2>(1);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [goal, setGoal] = useState<DailyXpGoal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function finish() {
    if (!courseId || !goal) return;
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          dailyXpGoal: goal,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Something went wrong. Please try again.");
        setPending(false);
        return;
      }
      // A full page load so the proxy and every page see the new session cookie.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/learn");
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-stone-600">Step {step} of 2</p>

      {step === 1 ? (
        <section aria-labelledby="course-heading">
          <h1 id="course-heading" className="mb-2 text-3xl text-wine-700">
            What do you want to learn?
          </h1>
          <p className="mb-8 text-stone-600">Lessons are taught in English.</p>
          <ul className="space-y-4" role="radiogroup" aria-labelledby="course-heading">
            {courses.map((course) => {
              const selected = course.id === courseId;
              return (
                <li key={course.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={!course.isAvailable}
                    onClick={() => setCourseId(course.id)}
                    className={`${tile} flex min-h-20 w-full items-center gap-4 rounded-3xl px-6 text-left ${
                      selected
                        ? "border-gold-500 bg-gold-50 ring-1 ring-gold-500 [--btn-edge:var(--color-gold-600)]"
                        : "border-white bg-white [--btn-edge:var(--color-stone-200)] hover:border-stone-200"
                    } disabled:cursor-not-allowed disabled:border-stone-100 disabled:bg-stone-100`}
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-wine-600 font-display text-sm font-black uppercase text-white">
                      {course.languageCode}
                    </span>
                    <span className="flex-1 font-display text-xl font-extrabold">{course.name}</span>
                    {!course.isAvailable && (
                      <span className="rounded-full bg-stone-200 px-2 py-1 text-xs font-semibold text-stone-700">
                        Coming soon
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" disabled={!courseId} onClick={() => setStep(2)} className={`${primaryButton} mt-8`}>
            Continue
          </button>
        </section>
      ) : (
        <section aria-labelledby="goal-heading">
          <h1 id="goal-heading" className="mb-2 text-3xl text-wine-700">
            Pick a daily goal
          </h1>
          <p className="mb-8 text-stone-600">Correct answers and finished lessons earn XP. You can keep going past your goal.</p>
          <ul className="grid grid-cols-2 gap-4" role="radiogroup" aria-labelledby="goal-heading">
            {DAILY_XP_GOALS.map((value) => {
              const selected = value === goal;
              const look = GOAL_LOOKS[value];
              return (
                <li key={value}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setGoal(value)}
                    className={`${tile} flex min-h-32 w-full flex-col items-start justify-between gap-4 rounded-3xl p-4 text-left ${look.card} ${
                      selected ? "border-gold-500 ring-1 ring-gold-500 [--btn-edge:var(--color-gold-600)]" : `${look.border} ${look.edge}`
                    }`}
                  >
                    <span className={`flex size-10 items-center justify-center rounded-2xl bg-white/80 ${look.icon}`}>
                      <look.Icon className="size-6" />
                    </span>
                    <span>
                      <span className="block font-display text-xl font-extrabold">{GOAL_LABELS[value]}</span>
                      <span className="block text-base font-semibold">{value} XP a day</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {error && (
            <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-4 text-base text-red-700">
              {error}
            </p>
          )}

          <div className="mt-8 flex gap-4">
            <button type="button" onClick={() => setStep(1)} disabled={pending} className={secondaryButton}>
              Back
            </button>
            <button type="button" disabled={!goal || pending} onClick={finish} className={primaryButton}>
              {pending ? "Saving…" : "Start learning"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
