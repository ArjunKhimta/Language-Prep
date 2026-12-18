// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HintButton } from "@/components/lesson/HintButton";
import { LearnStep } from "@/components/lesson/LearnStep";
import { loadContent } from "@/lib/content/load";
import { cardGerman } from "@/lib/learn";

// The Learn step and the Hint button, rendered in jsdom. No real API calls and
// no browser voice unless a test fakes one.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const food = loadContent().bundles[0].lessons.find((lesson) => lesson.id === "de-u2-l1")!;
const learn = food.learn;
const englishFor = new Map(learn.cards.map((card) => [cardGerman(card), card.en]));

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
  vi.unstubAllGlobals();
});

const buttons = () => [...container.querySelectorAll("button")];
const button = (label: string | RegExp) =>
  buttons().find((b) => (typeof label === "string" ? b.textContent?.trim() === label : label.test(b.textContent ?? "")));
const click = (target: Element | undefined) =>
  act(async () => {
    (target as HTMLElement).click();
  });

async function renderLearn(props: { firstTime?: boolean } = {}) {
  const onDone = vi.fn();
  await act(async () => {
    root.render(
      createElement(LearnStep, {
        learn,
        firstTime: props.firstTime ?? true,
        hearts: 5,
        totalExercises: 8,
        onDone,
        onQuit: vi.fn(),
      }),
    );
  });
  return onDone;
}

async function toMatch() {
  for (let i = 0; i <= learn.cards.length; i++) await click(button(/^(Next|Quick check)$/));
}

describe("word cards", () => {
  it("show the German with its article first, and the English after a tap", async () => {
    await renderLearn();
    const first = learn.cards[0];
    const cardButton = buttons().find((b) => b.getAttribute("aria-pressed") !== null)!;

    expect(container.querySelector("[data-article]")?.textContent).toBe(first.article);
    expect(cardButton.textContent).toContain(first.de);
    expect(cardButton.textContent).not.toContain(first.en);
    expect(container.textContent).toContain(`1 of ${learn.cards.length + 2}`);

    await click(cardButton);
    expect(cardButton.getAttribute("aria-pressed")).toBe("true");
    expect(cardButton.textContent).toContain(first.en);
    expect(container.textContent).toContain(`${cardGerman(first)} means ${first.en}`); // read out by screen readers
  });

  it("show the plural on the back when there is one", async () => {
    const family = loadContent().bundles[0].lessons.find((lesson) => lesson.id === "de-u2-l2")!;
    await act(async () => {
      root.render(createElement(LearnStep, { learn: family.learn, firstTime: true, hearts: 5, totalExercises: 8, onDone: vi.fn(), onQuit: vi.fn() }));
    });
    const index = family.learn.cards.findIndex((card) => card.plural);
    for (let i = 0; i < index; i++) await click(button("Next"));
    await click(buttons().find((b) => b.getAttribute("aria-pressed") !== null));
    expect(container.textContent).toContain("Plural: die Brüder");
  });

  it("go through every card, then the tip, then the match", async () => {
    await renderLearn();
    for (const card of learn.cards) {
      expect(container.textContent).toContain(card.de);
      await click(button("Next"));
    }
    expect(container.textContent).toContain(learn.tip.title);
    expect(container.textContent).toContain(learn.tip.body);
    await click(button("Quick check"));
    expect(container.textContent).toContain("Match the pairs");
  });
});

describe("Skip to exercises", () => {
  it("isn't offered the first time through", async () => {
    await renderLearn({ firstTime: true });
    expect(button("Skip to exercises")).toBeUndefined();
  });

  it("is offered on a replay, and goes straight to the exercises", async () => {
    const onDone = await renderLearn({ firstTime: false });
    await click(button("Skip to exercises"));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe("the match check", () => {
  const germanButtons = () => buttons().filter((b) => b.lang === "de" && englishFor.has(b.textContent!.replace(/[✓✕]|\(matched\)/g, "").trim()));
  const text = (b: HTMLButtonElement) => b.textContent!.replace(/[✓✕]|\(matched\)/g, "").trim();

  it("only lets you start once all 3 pairs are matched", async () => {
    const onDone = await renderLearn();
    await toMatch();
    const start = () => button(/Start exercises|Match all 3 to start/) as HTMLButtonElement;
    expect(start().disabled).toBe(true);
    expect(germanButtons()).toHaveLength(3);

    for (const german of germanButtons().map(text)) {
      await click(germanButtons().find((b) => text(b) === german));
      await click(buttons().find((b) => text(b) === englishFor.get(german)));
    }
    expect(container.textContent).toContain("All matched");
    expect(germanButtons().every((b) => b.disabled)).toBe(true);
    expect(start().disabled).toBe(false);
    expect(start().textContent).toBe("Start exercises");

    await click(start());
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("marks a wrong pair with ✕ and lets you try again", async () => {
    await renderLearn();
    await toMatch();
    const [a, b] = germanButtons().map(text);
    await click(germanButtons().find((x) => text(x) === a));
    await click(buttons().find((x) => text(x) === englishFor.get(b)));

    expect(container.textContent).toContain("Not a pair. Try again.");
    expect(container.textContent).toContain("✕");
    expect(germanButtons().some((x) => x.disabled)).toBe(false);
  });
});

describe("the speaker button", () => {
  it("is hidden when the device has no German voice", async () => {
    await renderLearn();
    expect(container.querySelector('[aria-label^="Say"]')).toBeNull();
  });

  it("says the card in German, with its article", async () => {
    const speak = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      lang = "";
      voice: unknown = null;
      rate = 1;
      constructor(public text: string) {}
    });
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => [{ lang: "de-DE", name: "Anna" }],
      speak,
      cancel: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    await renderLearn();
    const speaker = container.querySelector<HTMLButtonElement>('[aria-label^="Say"]');
    expect(speaker).not.toBeNull();
    await click(speaker!);
    expect(speak.mock.calls[0][0].text).toBe(cardGerman(learn.cards[0]));
  });
});

describe("the Hint button", () => {
  function reply(body: unknown, status: number) {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }

  async function renderHint(hint: string | null = null) {
    const onHint = vi.fn();
    await act(async () => {
      root.render(createElement(HintButton, { attemptId: "a1", exerciseId: "de-u1-l1-e7", hint, onHint, disabled: false }));
    });
    return onHint;
  }

  it("says up front that a hint costs the perfect bonus", async () => {
    await renderHint();
    expect(button("Hint")).toBeDefined();
    expect(container.textContent).toContain("Using a hint means no perfect bonus");
  });

  it("asks the server for the hint and hands it on", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(reply({ exerciseId: "de-u1-l1-e7", hint: "Starts with “b”" }, 200));
    vi.stubGlobal("fetch", fetchMock);
    const onHint = await renderHint();
    await click(button("Hint"));

    expect(fetchMock.mock.calls[0][0]).toBe("/api/attempts/a1/hint");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({ exerciseId: "de-u1-l1-e7" });
    expect(onHint).toHaveBeenCalledWith("Starts with “b”");
  });

  it("shows a hint that has been given", async () => {
    await renderHint("Starts with “b”");
    expect(button("Hint")).toBeUndefined();
    expect(container.querySelector('[role="status"]')?.textContent).toContain("Starts with “b”");
  });

  it("offers to try again if the hint can't be fetched", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new TypeError("offline")));
    const onHint = await renderHint();
    await click(button("Hint"));
    expect(onHint).not.toHaveBeenCalled();
    expect(button("Try the hint again")).toBeDefined();
    expect(container.textContent).toContain("Couldn't get a hint just now.");
  });
});
