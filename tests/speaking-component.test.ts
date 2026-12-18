// @vitest-environment jsdom
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Speaking } from "@/components/exercises/Speaking";

// The speaking exercise rendered in jsdom, with a fake speech recognition in
// place of the browser's. No microphone and no network.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Handler<T> = ((event: T) => void) | null;

/** Stands in for the browser's SpeechRecognition. Tests drive it through `last`. */
class FakeRecognition {
  static last: FakeRecognition | null = null;
  lang = "";
  interimResults = false;
  continuous = true;
  maxAlternatives = 0;
  onresult: Handler<unknown> = null;
  onerror: Handler<{ error: string }> = null;
  onend: (() => void) | null = null;
  started = false;
  constructor() {
    FakeRecognition.last = this;
  }
  start() {
    this.started = true;
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.onend?.();
  }
  hear(text: string, isFinal: boolean) {
    this.onresult?.({ resultIndex: 0, results: { length: 1, 0: Object.assign([{ transcript: text }], { isFinal }) } });
  }
  fail(error: string) {
    this.onerror?.({ error });
    this.onend?.();
  }
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  FakeRecognition.last = null;
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

const button = (label: string) =>
  [...container.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label || b.textContent?.trim() === label);
const click = (target: Element | undefined) =>
  act(async () => {
    (target as HTMLElement).click();
  });

/** The exercise with its answer held in state, as the players do. Returns the latest answer and the skip spy. */
async function renderSpeaking(disabled = false) {
  const onSkip = vi.fn();
  const answers: string[] = [];
  function Harness() {
    const [value, setValue] = useState("");
    return createElement(Speaking, {
      text: "Das ist mein Vater.",
      translation: "This is my father.",
      value,
      onChange: (heard: string) => {
        answers.push(heard);
        setValue(heard);
      },
      onSkip,
      disabled,
      labelledBy: "prompt",
    });
  }
  await act(async () => {
    root.render(createElement(Harness));
  });
  return { onSkip, answers };
}

describe("Speaking", () => {
  it("shows the sentence, its meaning and the mic", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    await renderSpeaking();
    expect(container.textContent).toContain("Das ist mein Vater.");
    expect(container.textContent).toContain("This is my father.");
    expect(button("Tap and say it in German")).toBeDefined();
  });

  it("listens in German, shows what it hears, and keeps the final text as the answer", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const { answers } = await renderSpeaking();
    await click(button("Tap and say it in German"));

    const recognition = FakeRecognition.last!;
    expect(recognition.started).toBe(true);
    expect(recognition.lang).toBe("de-DE");
    expect(button("Stop listening")?.getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("Listening… tap to stop");

    await act(async () => recognition.hear("Das ist", false));
    expect(container.textContent).toContain("“Das ist”");
    expect(answers).toEqual([]); // nothing to check until it's final

    await act(async () => {
      recognition.hear("Das ist mein Vater", true);
      recognition.onend?.();
    });
    expect(answers).toEqual(["Das ist mein Vater"]);
    expect(container.textContent).toContain("We heard");
    expect(container.textContent).toContain("Tap the mic to say it again");
  });

  it("keeps what it heard when stopped before a final result", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const { answers } = await renderSpeaking();
    await click(button("Tap and say it in German"));
    await act(async () => FakeRecognition.last!.hear("Das ist mein", false));
    await click(button("Stop listening"));
    expect(answers).toEqual(["Das ist mein"]);
  });

  it("says when the microphone is blocked", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    await renderSpeaking();
    await click(button("Tap and say it in German"));
    await act(async () => FakeRecognition.last!.fail("not-allowed"));
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/microphone is blocked/);
  });

  it("says when it heard nothing", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    await renderSpeaking();
    await click(button("Tap and say it in German"));
    await act(async () => FakeRecognition.last!.fail("no-speech"));
    expect(container.querySelector('[role="alert"]')?.textContent).toMatch(/Didn't catch that/);
  });

  it("explains when the browser can't listen, and still offers the skip", async () => {
    const { onSkip } = await renderSpeaking(); // no SpeechRecognition stubbed, as in Firefox
    expect(button("Tap and say it in German")).toBeUndefined();
    expect(container.textContent).toContain("This browser can't listen to speech");
    await click(button("Can't speak now"));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it("offers Can't speak now while answering, but not once it's being checked", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const { onSkip } = await renderSpeaking();
    await click(button("Can't speak now"));
    expect(onSkip).toHaveBeenCalledTimes(1);

    act(() => root.unmount());
    root = createRoot(container);
    await renderSpeaking(true);
    expect((button("Can't speak now") as HTMLButtonElement).disabled).toBe(true);
    expect((button("Tap and say it in German") as HTMLButtonElement).disabled).toBe(true);
  });
});
