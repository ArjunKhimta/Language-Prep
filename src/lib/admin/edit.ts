import { lessonFileSchema, type ExerciseTypeName } from "@/lib/content/schema";
import { lessonToContent, type AdminLesson } from "./export";

// Admin edits (DECISIONS.md §13), part 2. Pure: no database. Every edit is
// applied to the whole lesson and checked with the seed's own content rules
// (lessonFileSchema), so the admin panel can't save anything the seed would
// refuse: an answer that isn't an option, a speaking word the lesson hasn't
// taught, a change that breaks a Learn card, and so on.

export type LessonEdit =
  | { kind: "lesson"; title: string; xpReward: number }
  | { kind: "exercise"; exerciseId: string; prompt: string; data: unknown }
  | { kind: "add"; type: ExerciseTypeName; prompt: string; data: unknown };

/** `field` is "title", "xpReward", "prompt", "data.answer" …, or "form" for the form as a whole. */
export type FieldError = { field: string; message: string };

export type EditResult =
  | { ok: true; lesson: AdminLesson; exerciseId: string | null }
  | { ok: false; errors: FieldError[] };

/** The next free id in the lesson's own pattern: de-u1-l1-e9 → de-u1-l1-e10. */
export function nextExerciseId(lesson: Pick<AdminLesson, "id" | "exercises">): string {
  const numbers = lesson.exercises.map((e) => Number(/-e(\d+)$/.exec(e.id)?.[1] ?? 0));
  return `${lesson.id}-e${Math.max(0, ...numbers) + 1}`;
}

export function applyEdit(lesson: AdminLesson, edit: LessonEdit): EditResult {
  const exercises = [...lesson.exercises].sort((a, b) => a.order - b.order);
  let next: AdminLesson;
  let exerciseId: string | null = null;

  switch (edit.kind) {
    case "lesson":
      next = { ...lesson, exercises, title: edit.title, xpReward: edit.xpReward };
      break;
    case "exercise": {
      const index = exercises.findIndex((e) => e.id === edit.exerciseId);
      if (index === -1) return { ok: false, errors: [{ field: "form", message: "This exercise isn't in the lesson." }] };
      exerciseId = edit.exerciseId;
      // The type never changes: old answers and review items must still fit it.
      next = { ...lesson, exercises: exercises.map((e, i) => (i === index ? { ...e, prompt: edit.prompt, data: edit.data } : e)) };
      break;
    }
    case "add": {
      exerciseId = nextExerciseId(lesson);
      const order = Math.max(0, ...exercises.map((e) => e.order)) + 1;
      next = { ...lesson, exercises: [...exercises, { id: exerciseId, order, type: edit.type, prompt: edit.prompt, data: edit.data }] };
      break;
    }
  }

  const target = exerciseId === null ? -1 : next.exercises.findIndex((e) => e.id === exerciseId);
  const checked = lessonFileSchema.safeParse(JSON.parse(JSON.stringify(lessonToContent(next))));
  if (!checked.success) {
    const errors = checked.error.issues.map((issue) => toFieldError(issue.path, issue.message, target));
    return { ok: false, errors: dedupe(errors) };
  }

  // Save the checked version: trimmed text and filled-in defaults (no nouns → []).
  return {
    ok: true,
    exerciseId,
    lesson: {
      ...next,
      title: checked.data.title,
      xpReward: checked.data.xpReward,
      exercises: next.exercises.map((e, i) => ({ ...e, prompt: checked.data.exercises[i].prompt, data: checked.data.exercises[i].data })),
    },
  };
}

function toFieldError(path: PropertyKey[], message: string, target: number): FieldError {
  const [head, index, ...rest] = path;
  if (head === "title" || head === "xpReward") return { field: head, message };
  if (head === "exercises" && index === target) {
    // ["data", "nouns", 0] → "data.nouns": errors belong to the whole field.
    const field = rest.slice(0, 2).filter((part) => typeof part === "string").join(".");
    return { field: field || "form", message };
  }
  if (head === "exercises" && typeof index === "number") return { field: "form", message: `Exercise ${index + 1}: ${message}` };
  if (head === "learn") {
    const card = path[1] === "cards" && typeof path[2] === "number" ? ` card ${path[2] + 1}` : "";
    return {
      field: "form",
      message: `This change breaks the Learn step${card}: ${message}. The Learn step is only edited in the JSON files.`,
    };
  }
  return { field: "form", message };
}

function dedupe(errors: FieldError[]): FieldError[] {
  const seen = new Set<string>();
  return errors.filter((e) => {
    const key = `${e.field}\n${e.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
