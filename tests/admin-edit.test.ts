// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyEdit, nextExerciseId } from "@/lib/admin/edit";
import type { AdminLesson } from "@/lib/admin/export";
import { dataFromForm, formFieldFor, formFromExercise } from "@/lib/admin/forms";
import { loadContent } from "@/lib/content/load";
import { EXERCISE_TYPES } from "@/lib/exercises";
import { adminExerciseSchema, adminLessonSchema, adminNewExerciseSchema } from "@/lib/validation";

// Admin panel part 2 (DECISIONS.md §13): saving title and XP, exercise edits
// and new exercises, each checked against the whole lesson with the seed's
// content rules. The database transaction and roles are covered by the API
// check on a running server.

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const { ExerciseEditor } = await import("@/components/admin/ExerciseEditor");
const { LessonSettingsForm } = await import("@/components/admin/LessonSettingsForm");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const lessons = loadContent().bundles[0].lessons;
const stored = (index = 0): AdminLesson => {
  const lesson = lessons[index];
  return {
    id: lesson.id,
    unitId: lesson.unitId,
    order: lesson.order,
    title: lesson.title,
    xpReward: lesson.xpReward,
    learn: lesson.learn,
    exercises: lesson.exercises.map((e, i) => ({ id: e.id, order: i + 1, type: e.type, prompt: e.prompt, data: e.data })),
  };
};

describe("applyEdit", () => {
  it("saves a new title and XP reward, trimmed", () => {
    const result = applyEdit(stored(), { kind: "lesson", title: "  Hello there ", xpReward: 12 });
    expect(result.ok && [result.lesson.title, result.lesson.xpReward]).toEqual(["Hello there", 12]);
  });

  it("refuses an empty title, pointing at the title field", () => {
    const result = applyEdit(stored(), { kind: "lesson", title: "  ", xpReward: 10 });
    expect(!result.ok && result.errors.map((e) => e.field)).toEqual(["title"]);
  });

  it("saves a changed exercise and leaves the rest alone", () => {
    const data = { options: ["Guten Morgen", "Gute Nacht", "Guten Abend", "Hallo"], answer: "Guten Morgen" };
    const result = applyEdit(stored(), { kind: "exercise", exerciseId: "de-u1-l1-e1", prompt: "Good morning?", data });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.exerciseId).toBe("de-u1-l1-e1");
    expect(result.lesson.exercises[0]).toMatchObject({ prompt: "Good morning?", data, type: "MULTIPLE_CHOICE" });
    expect(result.lesson.exercises.slice(1)).toEqual(stored().exercises.slice(1));
  });

  it("points a content error at its field: an answer that isn't an option", () => {
    const data = { options: ["Guten Morgen", "Gute Nacht", "Guten Abend", "Guten Tag"], answer: "Hallo" };
    const result = applyEdit(stored(), { kind: "exercise", exerciseId: "de-u1-l1-e1", prompt: "x", data });
    expect(!result.ok && result.errors).toEqual([{ field: "data.answer", message: "answer must be one of the options" }]);
  });

  it("refuses data of the wrong shape for the exercise's type (the type never changes)", () => {
    const result = applyEdit(stored(), { kind: "exercise", exerciseId: "de-u1-l1-e1", prompt: "x", data: { text: "Hallo", nouns: [] } });
    expect(result.ok).toBe(false);
  });

  it("refuses a change that breaks the Learn step, and says it's JSON-only", () => {
    // "Tschüss" is on a Learn card; exercise 2's prompt and exercise 5's options use it.
    const lesson = stored();
    const e5 = { options: ["Guten Abend", "Guten Morgen", "Hallo", "Danke"], answer: "Guten Abend" };
    const first = applyEdit(lesson, { kind: "exercise", exerciseId: "de-u1-l1-e5", prompt: "x", data: e5 });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const e2 = lesson.exercises[1];
    const result = applyEdit(first.lesson, { kind: "exercise", exerciseId: e2.id, prompt: "What does “Bye” mean?", data: e2.data });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0].field).toBe("form");
    expect(result.errors[0].message).toMatch(/breaks the Learn step card 3: "Tschüss" doesn't appear.*only edited in the JSON files/);
  });

  it("refuses a change that breaks another exercise, naming it", () => {
    // The speaking sentence (exercise 9) needs "komme", "aus" and "England" from exercise 6.
    const data = { words: ["Ich", "heiße", "Anna", "bin"], answer: ["Ich", "heiße", "Anna"] };
    const result = applyEdit(stored(), { kind: "exercise", exerciseId: "de-u1-l1-e6", prompt: "x", data });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((e) => e.field === "form" && e.message.startsWith("Exercise 9:"))).toBe(true);
  });

  it("adds an exercise at the end with the next id, checked like the rest", () => {
    const lesson = stored();
    const result = applyEdit(lesson, { kind: "add", type: "SPEAKING", prompt: "Say this in German.", data: { text: "Guten Abend!", translation: "Good evening!" } });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.exerciseId).toBe("de-u1-l1-e10");
    expect(result.lesson.exercises.at(-1)).toMatchObject({ id: "de-u1-l1-e10", order: 10, type: "SPEAKING" });

    const untaught = applyEdit(lesson, { kind: "add", type: "SPEAKING", prompt: "Say this.", data: { text: "Ich trinke Kaffee", translation: "x" } });
    expect(!untaught.ok && untaught.errors.map((e) => e.field)).toEqual(["data.text", "data.text"]);
  });

  it("an unknown exercise is refused", () => {
    const result = applyEdit(stored(), { kind: "exercise", exerciseId: "nope", prompt: "x", data: {} });
    expect(!result.ok && result.errors[0].message).toBe("This exercise isn't in the lesson.");
  });

  it("numbers new ids after the highest one", () => {
    expect(nextExerciseId({ id: "de-u1-l1", exercises: [{ id: "de-u1-l1-e2" }, { id: "de-u1-l1-e11" }] as AdminLesson["exercises"] })).toBe("de-u1-l1-e12");
    expect(nextExerciseId({ id: "x", exercises: [] })).toBe("x-e1");
  });
});

describe("the exercise form", () => {
  it("gives back every real exercise's data unchanged", () => {
    for (const lesson of lessons) {
      for (const exercise of lesson.exercises) {
        const form = formFromExercise(exercise.type, exercise.prompt, exercise.data);
        expect(form.prompt).toBe(exercise.prompt);
        const parsed = { ...exercise.data } as Record<string, unknown>;
        expect(dataFromForm(exercise.type, form), exercise.id).toEqual(parsed);
      }
    }
  });

  it("splits words, nouns and other answers the way they're typed", () => {
    const form = { ...formFromExercise("FILL_BLANK", "", {}), sentence: " Das ist ___. ", answer: " der Tag ", alternatives: "Tag\n\n  ein Tag ", nouns: "Tag, Abend  Morgen" };
    expect(dataFromForm("FILL_BLANK", form)).toEqual({ sentence: "Das ist ___.", answer: "der Tag", alternatives: ["Tag", "ein Tag"], nouns: ["Tag", "Abend", "Morgen"] });
    const wb = { ...formFromExercise("WORD_BANK", "", {}), answerWords: " Ich  bin Tom ", extraWords: "du heiße" };
    expect(dataFromForm("WORD_BANK", wb)).toEqual({ words: ["Ich", "bin", "Tom", "du", "heiße"], answer: ["Ich", "bin", "Tom"] });
  });

  it("puts each server error on a field the form shows", () => {
    expect(formFieldFor("MULTIPLE_CHOICE", "data.answer")).toBe("options");
    expect(formFieldFor("WORD_BANK", "data.answer")).toBe("answerWords");
    expect(formFieldFor("FILL_BLANK", "data.answer")).toBe("answer");
    expect(formFieldFor("SPEAKING", "data.text")).toBe("text");
    expect(formFieldFor("LISTENING", "something.else")).toBe("form");
  });
});

describe("request shapes", () => {
  it("checks XP as a whole number from 1 to 100", () => {
    expect(adminLessonSchema.safeParse({ title: "A", xpReward: 10 }).success).toBe(true);
    for (const xpReward of [0, 101, 2.5, "10", null]) expect(adminLessonSchema.safeParse({ title: "A", xpReward }).success).toBe(false);
  });

  it("doesn't let an exercise edit change the type", () => {
    expect(adminExerciseSchema.safeParse({ prompt: "x", data: {} }).success).toBe(true);
    expect(adminExerciseSchema.safeParse({ prompt: "x", data: {}, type: "LISTENING" }).success).toBe(false);
  });

  it("takes every exercise type for a new exercise", () => {
    for (const type of EXERCISE_TYPES) expect(adminNewExerciseSchema.safeParse({ type, prompt: "x", data: {} }).success).toBe(true);
    expect(adminNewExerciseSchema.safeParse({ type: "MATCH", prompt: "x", data: {} }).success).toBe(false);
  });
});

let container: HTMLDivElement;
let root: Root;
const fetchMock = vi.fn();
beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  refresh.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const reply = (status: number, body: unknown) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
const button = (text: string) => [...container.querySelectorAll("button")].find((b) => b.textContent === text)!;
const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!;
  setter.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
};
const submit = async () => act(async () => container.querySelector("form")!.requestSubmit());

describe("ExerciseEditor", () => {
  const e1 = lessons[0].exercises[0];

  it("sends the edited exercise and shows that it's live", async () => {
    await act(async () => root.render(createElement(ExerciseEditor, { mode: "edit", exerciseId: e1.id, type: e1.type, prompt: e1.prompt, data: e1.data })));
    await act(async () => button("Edit exercise").click());
    type(container.querySelector('[aria-label="Option 4"]')!, "Hallo");
    await act(async () => (container.querySelector('[aria-label="Option 4 is the right answer"]') as HTMLInputElement).click());
    reply(200, { exerciseId: e1.id });
    await submit();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`/api/admin/exercises/${e1.id}`);
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body)).toEqual({ prompt: e1.prompt, data: { options: ["Guten Morgen", "Gute Nacht", "Guten Abend", "Hallo"], answer: "Hallo" } });
    expect(refresh).toHaveBeenCalled();
    expect(container.querySelector('[role="status"]')!.textContent).toContain("Learners get the new version now");
    expect(container.querySelector("form")).toBeNull();
  });

  it("shows the server's problems next to their fields, and keeps what was typed", async () => {
    await act(async () => root.render(createElement(ExerciseEditor, { mode: "add", lessonId: "de-u1-l1" })));
    await act(async () => button("Add an exercise").click());
    const select = container.querySelector("select")!;
    await act(async () => {
      select.value = "SPEAKING";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const text = container.querySelector<HTMLInputElement>('input[lang="de"]')!;
    await act(async () => type(text, "Ich trinke"));
    reply(400, {
      error: "x",
      code: "INVALID_CONTENT",
      fieldErrors: [
        { field: "data.text", message: '"trinke" isn\'t used in this lesson\'s other exercises' },
        { field: "prompt", message: "Too small" },
        { field: "form", message: "Exercise 9: something" },
      ],
    });
    await submit();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/admin/lessons/de-u1-l1/exercises");
    expect(JSON.parse(init.body)).toMatchObject({ type: "SPEAKING", data: { text: "Ich trinke", translation: "" } });
    expect(text.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(text.getAttribute("aria-describedby")!)!.textContent).toContain('"trinke"');
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("Exercise 9: something");
    expect(text.value).toBe("Ich trinke");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("shows the demo admin's refusal like any other problem", async () => {
    await act(async () => root.render(createElement(ExerciseEditor, { mode: "edit", exerciseId: e1.id, type: e1.type, prompt: e1.prompt, data: e1.data })));
    await act(async () => button("Edit exercise").click());
    reply(403, { error: "The demo admin can look but not save." });
    await submit();
    expect(container.querySelector('[role="alert"]')!.textContent).toBe("The demo admin can look but not save.");
  });
});

describe("LessonSettingsForm", () => {
  it("saves title and XP with PATCH, and shows field errors", async () => {
    await act(async () => root.render(createElement(LessonSettingsForm, { lessonId: "de-u1-l1", title: "Greetings", xpReward: 10 })));
    const xp = container.querySelector<HTMLInputElement>('input[type="number"]')!;
    await act(async () => type(xp, "150"));
    reply(400, { error: "XP reward is at most 100", fieldErrors: [{ field: "xpReward", message: "XP reward is at most 100" }] });
    await submit();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ title: "Greetings", xpReward: 150 });
    expect(fetchMock.mock.calls[0][1].method).toBe("PATCH");
    expect(xp.getAttribute("aria-invalid")).toBe("true");

    await act(async () => type(xp, "12"));
    reply(200, { lessonId: "de-u1-l1" });
    await submit();
    expect(container.querySelector('[role="status"]')!.textContent).toContain("Saved");
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
