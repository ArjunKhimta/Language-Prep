import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AI_DAILY_LIMIT,
  AI_LIMIT_MESSAGE,
  AI_UNAVAILABLE_MESSAGE,
  explainMistake,
  wrongAnswerKey,
  type ExplainDeps,
  type ExplainStore,
} from "@/lib/ai/explain";
import { AiUnavailableError } from "@/lib/ai/gemini";
import { loadContent } from "@/lib/content/load";
import type { StoredExercise } from "@/lib/exercises";

// "Explain my mistake" with an in-memory store and a mocked Gemini: no
// database and no real API calls.

const exercises: StoredExercise[] = loadContent().bundles.flatMap((bundle) =>
  bundle.lessons.flatMap((lesson) => lesson.exercises.map((exercise, index) => ({ ...exercise, order: index + 1 }))),
);
const byId = (id: string) => exercises.find((e) => e.id === id)!;

const FILL = "de-u1-l1-e7"; // "Ich ___ Tom." → bin
const LISTEN = "de-u1-l2-e6"; // "Ich bin acht Jahre alt."
const LISTEN_TAG = "de-u1-l1-e8"; // "Guten Tag"
const WORDS = "de-u1-l1-e3"; // Ich heiße Anna
const BRUEDER = "de-u2-l2-e7"; // "Ich habe zwei ___." → Brüder
const NOT_QUEUED = "de-u1-l1-e4";

const user = { id: "u1", timeZone: "Europe/Berlin" };
const now = new Date("2026-12-18T10:00:00Z");

class FakeStore implements ExplainStore {
  queue = new Map<string, Set<string>>([["u1", new Set([FILL, LISTEN, LISTEN_TAG, WORDS, BRUEDER])]]);
  cache = new Map<string, string>();
  counts = new Map<string, number>();

  async findQueuedExercise(userId: string, exerciseId: string) {
    return this.queue.get(userId)?.has(exerciseId) ? byId(exerciseId) : null;
  }
  async findCached(exerciseId: string, key: string) {
    return this.cache.get(`${exerciseId}|${key}`) ?? null;
  }
  async reserve(userId: string, date: string) {
    const next = (this.counts.get(`${userId}|${date}`) ?? 0) + 1;
    this.counts.set(`${userId}|${date}`, next);
    return next;
  }
  async release(userId: string, date: string) {
    const key = `${userId}|${date}`;
    this.counts.set(key, Math.max(0, (this.counts.get(key) ?? 0) - 1));
  }
  async save(exerciseId: string, key: string, explanation: string) {
    if (!this.cache.has(`${exerciseId}|${key}`)) this.cache.set(`${exerciseId}|${key}`, explanation);
  }
  used(date = "2026-12-18") {
    return this.counts.get(`u1|${date}`) ?? 0;
  }
}

let store: FakeStore;
let generate: ReturnType<typeof vi.fn<ExplainDeps["generate"]>>;
let log: ReturnType<typeof vi.fn<(message: string) => void>>;
const deps = (extra: Partial<ExplainDeps> = {}): ExplainDeps => ({ store, generate, now, log, ...extra });

beforeEach(() => {
  store = new FakeStore();
  generate = vi.fn<ExplainDeps["generate"]>().mockResolvedValue("“bin” goes with “ich”. Each person has its own form of sein.");
  log = vi.fn();
});

describe("a new explanation", () => {
  it("asks Gemini once, cleans the reply, caches it and counts it", async () => {
    generate.mockResolvedValue("**Bin** is the form of *sein* for ich.\n\nYou wrote bist, which goes with du.");
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());

    expect(outcome).toEqual({
      ok: true,
      body: { explanation: "Bin is the form of sein for ich. You wrote bist, which goes with du.", cached: false },
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(store.cache.get(`${FILL}|bist`)).toBe("Bin is the form of sein for ich. You wrote bist, which goes with du.");
    expect(store.used()).toBe(1);
  });

  it("sends Gemini the question, the right answer and what the learner gave", async () => {
    await explainMistake(user, { exerciseId: WORDS, answer: ["Ich", "bin", "Anna"] }, deps());
    const prompt = generate.mock.calls[0][0];
    expect(prompt.user).toContain("Translate: “My name is Anna.”");
    expect(prompt.user).toContain('Correct answer: "Ich heiße Anna"');
    expect(prompt.user).toContain('Learner built: "Ich bin Anna"');
  });
});

describe("the cache", () => {
  it("serves a saved explanation without calling Gemini or counting it", async () => {
    store.cache.set(`${FILL}|bist`, "Saved earlier.");
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());

    expect(outcome).toEqual({ ok: true, body: { explanation: "Saved earlier.", cached: true } });
    expect(generate).not.toHaveBeenCalled();
    expect(store.used()).toBe(0);
  });

  it("reuses the first answer for the same mistake asked again", async () => {
    await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    const again = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    expect(again).toMatchObject({ ok: true, body: { cached: true } });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("ignores punctuation and spaces in the key, but not capitals", () => {
    expect(wrongAnswerKey("Ich bin acht Jahre!")).toBe(wrongAnswerKey("Ich  bin acht Jahre"));
    expect(wrongAnswerKey("Ich bin acht Jahre")).not.toBe(wrongAnswerKey("ich bin acht jahre"));
    expect(wrongAnswerKey(["Ich", "bin", "Anna"])).toBe("Ich bin Anna");
  });

  it("is per exercise", async () => {
    store.cache.set(`${LISTEN}|bist`, "For another exercise.");
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: true, body: { cached: false } });
  });
});

describe("the daily limit", () => {
  const wrong = (n: number) => `falsch${n}`;

  it(`allows ${AI_DAILY_LIMIT} new explanations a day, then refuses without calling Gemini`, async () => {
    for (let n = 1; n <= AI_DAILY_LIMIT; n++) {
      expect(await explainMistake(user, { exerciseId: FILL, answer: wrong(n) }, deps()), `#${n}`).toMatchObject({ ok: true });
    }
    expect(generate).toHaveBeenCalledTimes(AI_DAILY_LIMIT);

    const over = await explainMistake(user, { exerciseId: FILL, answer: wrong(99) }, deps());
    expect(over).toEqual({ ok: false, status: 429, body: { error: AI_LIMIT_MESSAGE, code: "AI_LIMIT" } });
    expect(generate).toHaveBeenCalledTimes(AI_DAILY_LIMIT);
    expect(store.used()).toBe(AI_DAILY_LIMIT); // the refused one gave its slot back
  });

  it("still serves cached explanations after the limit", async () => {
    store.counts.set("u1|2026-12-18", AI_DAILY_LIMIT);
    store.cache.set(`${FILL}|bist`, "Saved earlier.");
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: true, body: { cached: true } });
  });

  it("starts again on the user's next local day", async () => {
    store.counts.set("u1|2026-12-18", AI_DAILY_LIMIT);
    // 23:30 UTC on the 18th is already the 19th in Berlin.
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps({ now: new Date("2026-12-18T23:30:00Z") }));
    expect(outcome).toMatchObject({ ok: true, body: { cached: false } });
    expect(store.used("2026-12-19")).toBe(1);
  });

  it("is per user", async () => {
    store.counts.set("u2|2026-12-18", AI_DAILY_LIMIT);
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: true });
  });
});

describe("when Gemini fails", () => {
  it.each([
    ["a timeout", new AiUnavailableError("timeout")],
    ["a rate limit", new AiUnavailableError("rate limited")],
    ["a missing key", new AiUnavailableError("missing key")],
    ["an unexpected error", new Error("boom")],
  ])("shows the calm message after %s, saves nothing and gives the slot back", async (_name, error) => {
    generate.mockRejectedValue(error);
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());

    expect(outcome).toEqual({ ok: false, status: 503, body: { error: AI_UNAVAILABLE_MESSAGE, code: "AI_UNAVAILABLE" } });
    expect(store.cache.size).toBe(0);
    expect(store.used()).toBe(0);
  });

  it("treats a reply that is empty after cleaning as a failure", async () => {
    generate.mockResolvedValue("** **");
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: false, status: 503 });
    expect(store.cache.size).toBe(0);
  });

  it("logs the reason but never the learner's answer", async () => {
    generate.mockRejectedValue(new AiUnavailableError("rate limited"));
    await explainMistake(user, { exerciseId: FILL, answer: "geheim" }, deps());
    expect(log).toHaveBeenCalledWith(expect.stringContaining("rate limited"));
    expect(log.mock.calls.join(" ")).not.toContain("geheim");
  });

  it("lets the user try again, which can then work", async () => {
    generate.mockRejectedValueOnce(new AiUnavailableError("timeout"));
    expect(await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps())).toMatchObject({ ok: false });
    expect(await explainMistake(user, { exerciseId: FILL, answer: "bist" }, deps())).toMatchObject({ ok: true });
    expect(store.used()).toBe(1);
  });
});

describe("what it refuses", () => {
  it.each([
    ["the right answer", FILL, "bin"],
    ["the right answer with other punctuation", LISTEN, "Ich bin acht Jahre alt"],
    ["an answer forgiven for its first capital", LISTEN_TAG, "guten Tag"],
    ["an answer forgiven for ue instead of ü", BRUEDER, "Brueder"],
    ["the right words in order", WORDS, ["Ich", "heiße", "Anna"]],
  ])("refuses %s, without calling Gemini", async (_name, exerciseId, answer) => {
    const outcome = await explainMistake(user, { exerciseId, answer }, deps());
    expect(outcome).toMatchObject({ ok: false, status: 400, body: { code: "NOT_WRONG" } });
    expect(generate).not.toHaveBeenCalled();
    expect(store.used()).toBe(0);
  });

  it("refuses an exercise that isn't in the user's review queue", async () => {
    const outcome = await explainMistake(user, { exerciseId: NOT_QUEUED, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: false, status: 404, body: { code: "NOT_IN_REVIEW" } });
    expect(generate).not.toHaveBeenCalled();
  });

  it("refuses another user's queue", async () => {
    const outcome = await explainMistake({ id: "u2", timeZone: null }, { exerciseId: FILL, answer: "bist" }, deps());
    expect(outcome).toMatchObject({ ok: false, status: 404 });
  });

  it("refuses an answer of the wrong shape", async () => {
    const outcome = await explainMistake(user, { exerciseId: FILL, answer: ["bist"] }, deps());
    expect(outcome).toMatchObject({ ok: false, status: 400 });
    expect(generate).not.toHaveBeenCalled();
  });
});
