"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { postJson } from "@/lib/client-api";
import { primaryButton, textInput } from "../styles";

/** The lesson's title and XP reward (admins only). The Learn step stays JSON-only. */
export function LessonSettingsForm({ lessonId, title, xpReward }: { lessonId: string; title: string; xpReward: number }) {
  const router = useRouter();
  const id = useId();
  const [form, setForm] = useState({ title, xpReward: String(xpReward) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    setSaved(false);
    const xp = Number(form.xpReward);
    const response = await postJson(`/api/admin/lessons/${lessonId}`, { title: form.title.trim(), xpReward: Number.isFinite(xp) && form.xpReward.trim() !== "" ? xp : NaN }, "PATCH");
    setSaving(false);
    if (response.ok) {
      setSaved(true);
      router.refresh();
      return;
    }
    const next: Record<string, string> = {};
    for (const problem of response.error.fieldErrors ?? [{ field: "form", message: response.error.error }]) {
      const field = problem.field === "title" || problem.field === "xpReward" ? problem.field : "form";
      next[field] = next[field] ? `${next[field]} ${problem.message}` : problem.message;
    }
    setErrors(next);
  }

  const err = (field: string) =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="text-base text-red-700">
        {errors[field]}
      </p>
    ) : null;
  const a11y = (field: string) => ({ "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined });

  return (
    <form onSubmit={save} noValidate className="mt-4 space-y-6">
      <div className="space-y-2">
        <label htmlFor={`${id}-title`} className="block text-base font-semibold text-stone-700">
          Title
        </label>
        <input id={`${id}-title`} type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={textInput} {...a11y("title")} />
        {err("title")}
      </div>
      <div className="space-y-2">
        <label htmlFor={`${id}-xp`} className="block text-base font-semibold text-stone-700">
          XP for completing it
        </label>
        <input
          id={`${id}-xp`}
          type="number"
          inputMode="numeric"
          min={1}
          max={100}
          value={form.xpReward}
          onChange={(e) => setForm({ ...form, xpReward: e.target.value })}
          className={`${textInput} sm:max-w-40`}
          {...a11y("xpReward")}
        />
        {err("xpReward")}
      </div>
      {errors.form && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-base text-red-700">
          {errors.form}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-2xl bg-green-50 p-4 text-base text-green-800">
          Saved. Learners see it now.
        </p>
      )}
      <button type="submit" disabled={saving} className={`${primaryButton} sm:w-auto`}>
        {saving ? "Saving…" : "Save title and XP"}
      </button>
    </form>
  );
}
