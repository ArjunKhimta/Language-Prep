"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { dataFromForm, EMPTY_FORM, FORM_FIELDS, formFieldFor, formFromExercise, type ExerciseForm, type FormField } from "@/lib/admin/forms";
import { postJson } from "@/lib/client-api";
import type { ExerciseTypeName } from "@/lib/content/schema";
import { TYPE_STYLES } from "../exercise-types";
import { primaryButton, secondaryButton, textInput } from "../styles";

type Props =
  | { mode: "edit"; exerciseId: string; type: ExerciseTypeName; prompt: string; data: unknown }
  | { mode: "add"; lessonId: string };

type Errors = Partial<Record<FormField, string[]>>;

const TYPES = Object.keys(TYPE_STYLES) as ExerciseTypeName[];

const LABELS: Record<Exclude<FormField, "form" | "options" | "answerIndex">, string> = {
  prompt: "Prompt (what the learner is asked)",
  answerWords: "Answer, word by word (separated by spaces)",
  extraWords: "Extra words to choose from (separated by spaces)",
  sentence: "Sentence, with ___ for the gap",
  answer: "Answer for the gap",
  alternatives: "Also accepted (one per line)",
  nouns: "Nouns (separated by commas)",
  text: "German text",
  translation: "English meaning",
};

/**
 * Edit an exercise's prompt and data, or add a new exercise to the end of the
 * lesson (admins only, DECISIONS.md §13). The server checks the whole lesson
 * with the seed's content rules, and each problem shows next to its field.
 */
export function ExerciseEditor(props: Props) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<ExerciseTypeName>(props.mode === "edit" ? props.type : "MULTIPLE_CHOICE");
  const initial = () => (props.mode === "edit" ? formFromExercise(props.type, props.prompt, props.data) : { ...EMPTY_FORM, options: [...EMPTY_FORM.options] as ExerciseForm["options"] });
  const [form, setForm] = useState<ExerciseForm>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  const set = <K extends keyof ExerciseForm>(key: K, value: ExerciseForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  function toggle() {
    // Opening starts from what's saved now (props update after router.refresh()).
    if (!open) setForm(initial());
    setErrors({});
    setSaved(null);
    setOpen(!open);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    const body = { prompt: form.prompt.trim(), data: dataFromForm(type, form) };
    const response =
      props.mode === "edit"
        ? await postJson(`/api/admin/exercises/${props.exerciseId}`, body, "PUT")
        : await postJson(`/api/admin/lessons/${props.lessonId}/exercises`, { type, ...body });
    setSaving(false);
    if (response.ok) {
      setOpen(false);
      if (props.mode === "add") setForm(initial());
      setSaved(props.mode === "edit" ? "Saved. Learners get the new version now." : "Added to the end of the lesson. Learners get it now.");
      router.refresh();
      return;
    }
    const next: Errors = {};
    for (const problem of response.error.fieldErrors ?? [{ field: "form", message: response.error.error }]) {
      const field = formFieldFor(type, problem.field);
      next[field] = [...(next[field] ?? []), problem.message];
    }
    setErrors(next);
  }

  const fieldId = (field: FormField) => `${id}-${field}`;
  const errorId = (field: FormField) => `${id}-${field}-error`;
  const errorText = (field: FormField) =>
    errors[field] ? (
      <p id={errorId(field)} className="text-base text-red-700">
        {errors[field]!.join(" ")}
      </p>
    ) : null;
  const a11y = (field: FormField) => ({ "aria-invalid": errors[field] ? true : undefined, "aria-describedby": errors[field] ? errorId(field) : undefined });

  function input(field: Exclude<keyof typeof LABELS, never>, multiline = false) {
    const value = form[field] as string;
    const common = { id: fieldId(field), value, ...a11y(field), lang: field === "translation" || field === "prompt" ? undefined : "de" };
    return (
      <div key={field} className="space-y-2">
        <label htmlFor={fieldId(field)} className="block text-base font-semibold text-stone-700">
          {field === "text" && type === "SPEAKING" ? "German sentence to say" : field === "text" ? "German text read aloud" : LABELS[field]}
        </label>
        {multiline ? (
          <textarea {...common} rows={3} onChange={(e) => set(field, e.target.value)} className={`${textInput} py-2`} />
        ) : (
          <input {...common} type="text" onChange={(e) => set(field, e.target.value)} className={textInput} />
        )}
        {errorText(field)}
      </div>
    );
  }

  const openLabel = props.mode === "edit" ? "Edit exercise" : "Add an exercise";

  return (
    <div className="mt-4">
      {saved && (
        <p role="status" className="mb-4 rounded-2xl bg-green-50 p-4 text-base text-green-800">
          {saved}
        </p>
      )}
      <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle} className={`${props.mode === "add" ? primaryButton : secondaryButton} w-full sm:w-auto`}>
        {open ? "Cancel" : openLabel}
      </button>

      {open && (
        <form id={id} onSubmit={save} noValidate className="mt-4 space-y-6 rounded-2xl border-2 border-stone-200 p-4 sm:p-6">
          {props.mode === "add" ? (
            <div className="space-y-2">
              <label htmlFor={fieldId("form")} className="block text-base font-semibold text-stone-700">
                Type
              </label>
              <select id={fieldId("form")} value={type} onChange={(e) => setType(e.target.value as ExerciseTypeName)} className={textInput}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_STYLES[t].label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-base text-stone-600">The type stays {TYPE_STYLES[type].label.toLowerCase()}: learners&apos; past answers and review items must still fit it.</p>
          )}

          {FORM_FIELDS[type].map((field) =>
            field === "options" ? (
              <fieldset key="options" className="space-y-2" {...a11y("options")}>
                <legend className="text-base font-semibold text-stone-700">Options (pick the right one)</legend>
                {form.options.map((option, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <label className="flex min-h-12 min-w-12 items-center justify-center">
                      <input
                        type="radio"
                        name={`${id}-answer`}
                        checked={form.answerIndex === i}
                        onChange={() => set("answerIndex", i)}
                        aria-label={`Option ${i + 1} is the right answer`}
                        className="size-5 accent-wine-600"
                      />
                    </label>
                    <input
                      type="text"
                      value={option}
                      lang="de"
                      aria-label={`Option ${i + 1}`}
                      onChange={(e) => set("options", form.options.map((o, j) => (j === i ? e.target.value : o)) as ExerciseForm["options"])}
                      className={textInput}
                    />
                  </div>
                ))}
                {errorText("options")}
              </fieldset>
            ) : (
              input(field as keyof typeof LABELS, field === "alternatives")
            ),
          )}

          {errors.form && (
            <p role="alert" className="rounded-xl bg-red-50 p-4 text-base text-red-700">
              {errors.form.join(" ")}
            </p>
          )}

          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? "Saving…" : props.mode === "edit" ? "Save exercise" : "Add exercise"}
          </button>
        </form>
      )}
    </div>
  );
}
