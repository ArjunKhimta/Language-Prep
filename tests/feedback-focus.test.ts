// @vitest-environment jsdom
import { createElement } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackSheet } from "@/components/lesson/FeedbackSheet";

// After "Explain my mistake", the tapped button is replaced by the explanation
// (or a message). Focus must go back to Continue, so Enter still moves on.
// Renders the real feedback sheet in jsdom with fetch mocked: no real API calls.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const wrong = { correct: false, correctAnswer: "Ich bin Tom.", note: null, answeredCount: 1 };
const explain = { exerciseId: "de-u1-l1-e7", answer: "bist" };

let container: HTMLDivElement;
let root: Root;
let onSubmit: ReturnType<typeof vi.fn<() => void>>;
let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function render(result = wrong) {
  await act(async () => {
    root.render(
      createElement(
        "form",
        { onSubmit: (event: SubmitEvent) => { event.preventDefault(); onSubmit(); } },
        createElement(FeedbackSheet, { result, continueLabel: "Continue", explain }),
      ),
    );
  });
}

const button = (label: RegExp) =>
  [...container.querySelectorAll("button")].find((b) => label.test(b.textContent ?? "")) as HTMLButtonElement | undefined;
const continueButton = () => button(/^Continue$/)!;

/** A tap: the button takes focus, then is clicked. Waits for the reply to render. */
async function tap(target: HTMLButtonElement) {
  await act(async () => {
    target.focus();
    target.click();
  });
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  onSubmit = vi.fn<() => void>();
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

describe("focus after Explain my mistake", () => {
  it("starts on Continue", async () => {
    await render();
    expect(document.activeElement).toBe(continueButton());
  });

  it.each([
    ["the explanation", () => json({ explanation: "Bin goes with ich.", cached: false }, 200), /Bin goes with ich\./],
    ["the unavailable message", () => json({ error: "Couldn't get an explanation right now.", code: "AI_UNAVAILABLE" }, 503), /Couldn't get an explanation right now\./],
    ["the daily limit message", () => json({ error: "You've used today's 20 explanations. More tomorrow!", code: "AI_LIMIT" }, 429), /More tomorrow!/],
  ])("goes back to Continue once %s shows", async (_name, reply, text) => {
    fetchMock.mockResolvedValue(reply());
    await render();
    await tap(button(/Explain my mistake/)!);

    expect(container.textContent).toMatch(text);
    expect(document.activeElement).toBe(continueButton());
    expect(document.activeElement).not.toBe(document.body);
  });

  it("goes back to Continue when the phone is offline", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await render();
    await tap(button(/Explain my mistake/)!);

    expect(container.textContent).toMatch(/Couldn't get an explanation right now\./);
    expect(document.activeElement).toBe(continueButton());
  });

  it("so Enter (submitting the focused Continue) still moves on", async () => {
    fetchMock.mockResolvedValue(json({ explanation: "Bin goes with ich.", cached: false }, 200));
    await render();
    await tap(button(/Explain my mistake/)!);

    const focused = document.activeElement as HTMLButtonElement;
    expect(focused.type).toBe("submit");
    await act(async () => focused.click());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("goes back to Continue again after Try again", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ error: "Couldn't get an explanation right now.", code: "AI_UNAVAILABLE" }, 503))
      .mockResolvedValueOnce(json({ explanation: "Bin goes with ich.", cached: false }, 200));
    await render();
    await tap(button(/Explain my mistake/)!);
    await tap(button(/Try again/)!);

    expect(container.textContent).toMatch(/Bin goes with ich\./);
    expect(document.activeElement).toBe(continueButton());
  });

  it("isn't offered after a right answer, and Continue keeps focus", async () => {
    await render({ ...wrong, correct: true });
    expect(button(/Explain my mistake/)).toBeUndefined();
    expect(document.activeElement).toBe(continueButton());
  });
});
