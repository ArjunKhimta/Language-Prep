import { describe, expect, it } from "vitest";
import { isLessonPlayable, lessonStatuses } from "@/lib/game/unlock";

// Course order: unit 1 has l1, l2, l3; unit 2 has l4, l5.
const ORDER = ["u1-l1", "u1-l2", "u1-l3", "u2-l1", "u2-l2"];

function statuses(completed: string[]) {
  return Object.fromEntries(lessonStatuses(ORDER, new Set(completed)));
}

describe("lesson unlocking", () => {
  it("unlocks only the first lesson for a new user", () => {
    expect(statuses([])).toEqual({
      "u1-l1": "unlocked",
      "u1-l2": "locked",
      "u1-l3": "locked",
      "u2-l1": "locked",
      "u2-l2": "locked",
    });
  });

  it("unlocks the next lesson when the one before is completed", () => {
    expect(statuses(["u1-l1"])).toMatchObject({ "u1-l1": "completed", "u1-l2": "unlocked", "u1-l3": "locked" });
    expect(statuses(["u1-l1", "u1-l2"])).toMatchObject({ "u1-l2": "completed", "u1-l3": "unlocked", "u2-l1": "locked" });
  });

  it("unlocks a unit's first lesson after the last lesson of the unit before", () => {
    expect(statuses(["u1-l1", "u1-l2", "u1-l3"])).toMatchObject({ "u1-l3": "completed", "u2-l1": "unlocked", "u2-l2": "locked" });
  });

  it("marks every lesson completed when all are done", () => {
    expect(new Set(Object.values(statuses(ORDER)))).toEqual(new Set(["completed"]));
  });

  it("keeps a completed lesson playable for replays", () => {
    const done = new Set(["u1-l1", "u1-l2"]);
    expect(isLessonPlayable("u1-l1", ORDER, done)).toBe(true);
    expect(isLessonPlayable("u1-l3", ORDER, done)).toBe(true);
    expect(isLessonPlayable("u2-l1", ORDER, done)).toBe(false);
  });

  it("never treats an unknown lesson as playable", () => {
    expect(isLessonPlayable("nope", ORDER, new Set(ORDER))).toBe(false);
  });

  it("handles an empty course", () => {
    expect(lessonStatuses([], new Set()).size).toBe(0);
  });
});
