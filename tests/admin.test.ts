// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { statsText } from "@/components/admin/AdminParts";
import { ExerciseDetails } from "@/components/admin/ExerciseDetails";
import { ExercisePreview } from "@/components/admin/ExercisePreview";
import { lessonToContent, type AdminLesson } from "@/lib/admin/export";
import { canEditContent, canViewAdmin } from "@/lib/admin/roles";
import { EMPTY_STATS, exerciseStats, mostMissed } from "@/lib/admin/stats";
import { lessonFileSchema } from "@/lib/content/schema";
import { loadContent } from "@/lib/content/load";
import { toClientExercise } from "@/lib/exercises";

// The admin panel, part 1 (DECISIONS.md §6, §13): roles, stats, export and the
// read-only views. The role check against the database is covered by the API
// check on a running server.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const lessons = loadContent().bundles[0].lessons;

describe("roles", () => {
  it("lets admins and the read-only demo admin in, and learners not", () => {
    expect(canViewAdmin("ADMIN")).toBe(true);
    expect(canViewAdmin("ADMIN_VIEWER")).toBe(true);
    expect(canViewAdmin("LEARNER")).toBe(false);
  });

  it("lets only admins save", () => {
    expect(canEditContent("ADMIN")).toBe(true);
    expect(canEditContent("ADMIN_VIEWER")).toBe(false);
    expect(canEditContent("LEARNER")).toBe(false);
  });
});

describe("exercise stats", () => {
  const stats = exerciseStats(
    [
      { exerciseId: "a", correct: true, count: 3 },
      { exerciseId: "a", correct: false, count: 1 },
      { exerciseId: "b", correct: false, count: 2 },
      { exerciseId: "c", correct: true, count: 5 },
    ],
    [
      { exerciseId: "b", count: 2 },
      { exerciseId: "d", count: 1 },
    ],
  );

  it("adds up answers, right answers and review items", () => {
    expect(stats.get("a")).toEqual({ answered: 4, correct: 3, rightRate: 0.75, inReview: 0 });
    expect(stats.get("b")).toEqual({ answered: 2, correct: 0, rightRate: 0, inReview: 2 });
    expect(stats.get("d")).toEqual({ answered: 0, correct: 0, rightRate: null, inReview: 1 });
  });

  it("lists the most missed first, leaving out ones nobody got wrong or answered", () => {
    const missed = mostMissed([{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }, { id: "e" }], stats);
    expect(missed.map((m) => m.exercise.id)).toEqual(["b", "a"]);
    expect(mostMissed([{ id: "a" }, { id: "b" }], stats, 1).map((m) => m.exercise.id)).toEqual(["b"]);
  });

  it("writes the stats line", () => {
    expect(statsText(stats.get("a")!)).toBe("75% right of 4 answers");
    expect(statsText(stats.get("b")!)).toBe("0% right of 2 answers · 2 in review");
    expect(statsText(EMPTY_STATS)).toBe("Not answered yet");
    expect(statsText({ answered: 1, correct: 1, rightRate: 1, inReview: 0 })).toBe("100% right of 1 answer");
  });
});

describe("Export JSON", () => {
  /** A lesson as the seed stores it: exercises get their position as `order`. */
  const asStored = (lesson: (typeof lessons)[number]): AdminLesson => ({
    id: lesson.id,
    unitId: lesson.unitId,
    order: lesson.order,
    title: lesson.title,
    xpReward: lesson.xpReward,
    learn: lesson.learn,
    exercises: lesson.exercises.map((e, i) => ({ id: e.id, order: i + 1, type: e.type, prompt: e.prompt, data: e.data })),
  });

  it("gives back every real lesson exactly, and it passes the seed's content checks", () => {
    for (const lesson of lessons) {
      const exported = JSON.parse(JSON.stringify(lessonToContent(asStored(lesson))));
      const checked = lessonFileSchema.safeParse(exported);
      expect(checked.success, lesson.id).toBe(true);
      expect(checked.data).toEqual(lesson);
    }
  });

  it("writes exercises in lesson order, whatever order they arrive in", () => {
    const stored = asStored(lessons[0]);
    const exported = lessonToContent({ ...stored, exercises: [...stored.exercises].reverse() });
    expect(exported.exercises.map((e) => e.id)).toEqual(lessons[0].exercises.map((e) => e.id));
    expect(Object.keys(exported.exercises[0])).toEqual(["id", "type", "prompt", "data"]);
  });
});

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const exercise = (id: string) => lessons.flatMap((l) => l.exercises.map((e, i) => ({ ...e, order: i + 1 }))).find((e) => e.id === id)!;

describe("admin views", () => {
  it("shows a word bank's answer and its extra words separately", async () => {
    const wb = exercise("de-u1-l1-e3"); // Ich heiße Anna
    await act(async () => root.render(createElement(ExerciseDetails, { type: wb.type, data: wb.data })));
    expect(container.textContent).toContain("AnswerIch heiße Anna");
    expect(container.textContent).toMatch(/Extra words.+/);
    expect(container.textContent).not.toMatch(/Extra words.*\bheiße\b/);
  });

  it("says so when an exercise's data doesn't fit its type", async () => {
    await act(async () => root.render(createElement(ExerciseDetails, { type: "SPEAKING", data: { text: "Hallo" } })));
    expect(container.textContent).toContain("doesn't match its type");
  });

  it("previews an exercise as learners get it, without its answer", async () => {
    const mc = exercise("de-u1-l1-e1");
    await act(async () => root.render(createElement(ExercisePreview, { exercise: toClientExercise(mc) })));
    const toggle = [...container.querySelectorAll("button")].find((b) => b.textContent === "Preview as learner")!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(container.textContent).toContain("nothing is sent or scored");
    expect(container.textContent).toContain(mc.prompt);
    // The options are there, and nothing marks which one is right.
    expect(container.querySelectorAll('[role="radio"], button').length).toBeGreaterThanOrEqual(5);
    expect(container.innerHTML).not.toMatch(/green|correct/i);
  });
});
