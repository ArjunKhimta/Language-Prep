// @vitest-environment jsdom
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FailedScreen } from "@/components/lesson/FailedScreen";
import { ResultsScreen } from "@/components/lesson/ResultsScreen";
import { ReviewSummary } from "@/components/review/ReviewSummary";
import type { CompleteResponse } from "@/lib/api-types";

// Screens taller than the phone (a perfect lesson's results at 375×812 is
// about 946 px) must scroll as a page: the wrapper behind the paper shapes
// clips instead of hiding (a hidden one is its own scroll box, cut off at the
// phone's height), and the main button is focused without scrolling to it.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (name === "generated") return [];
    if (statSync(full).isDirectory()) return files(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}
const sources = files(path.join(process.cwd(), "src")).map((file) => ({ file, source: readFileSync(file, "utf8") }));

describe("wrappers around paper shapes", () => {
  it("clip instead of hiding, on every screen that has them", () => {
    const withShapes = sources.filter(({ source }) => source.includes("<PaperShapes"));
    expect(withShapes.length).toBeGreaterThanOrEqual(6);
    const hidden = withShapes.filter(({ source }) => /isolate[^"`]*overflow-hidden|overflow-hidden[^"`]*isolate/.test(source));
    expect(hidden.map(({ file }) => path.relative(process.cwd(), file))).toEqual([]);
  });

  it("no component uses autoFocus, which scrolls to the button", () => {
    expect(sources.filter(({ source }) => /\bautoFocus\b/.test(source)).map(({ file }) => file)).toEqual([]);
  });
});

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const results: CompleteResponse = {
  xpEarned: 23,
  xp: { correct: 8, completion: 10, perfectBonus: 5, hintsUsed: 0 },
  accuracy: 1,
  correctCount: 8,
  totalCount: 9,
  skippedCount: 1,
  nextLessonId: null,
  streak: { current: 2, longest: 2, extendedToday: false },
  dailyGoal: { goal: 30, todayXp: 47, met: true, justMet: false, percent: 100 },
};

async function expectFocusedWithoutScrolling(element: ReturnType<typeof createElement>, label: RegExp) {
  const focus = vi.spyOn(HTMLElement.prototype, "focus");
  await act(async () => root.render(element));
  const target = [...container.querySelectorAll("button")].find((b) => label.test(b.textContent ?? ""));
  expect(document.activeElement).toBe(target);
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
}

describe("the main button is focused without scrolling the page", () => {
  it("results screen: Continue", async () => {
    await expectFocusedWithoutScrolling(createElement(ResultsScreen, { results, onContinue: vi.fn() }), /^Continue$/);
    expect(container.textContent).toContain("8 of 8 correct · 1 skipped");
  });

  it("out of hearts: Review", async () => {
    await expectFocusedWithoutScrolling(createElement(FailedScreen, { nextHeartAt: null, onReview: vi.fn(), onBack: vi.fn() }), /review/i);
  });

  it("review summary: Back to path, or Practise again", async () => {
    const stats = { answered: 2, correct: 2, xp: 2, heartsGained: 1, cleared: 0 };
    await expectFocusedWithoutScrolling(createElement(ReviewSummary, { stats, moreDue: 0, onAgain: vi.fn(), onDone: vi.fn() }), /^Back to path$/);
  });
});
