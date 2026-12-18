import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AiUnavailableError, GEMINI_MODEL, generateExplanation } from "@/lib/ai/gemini";

// The Gemini client with fetch mocked: no real API calls.

const prompt = { system: "Be a tutor.", user: "Learner typed: \"bist\"" };
const FAKE_KEY = "test-key-not-real";

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("AI_API_KEY", FAKE_KEY);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("generateExplanation", () => {
  it("calls the model from the one constant, with the key in a header and not the URL", async () => {
    fetchMock.mockResolvedValue(reply({ candidates: [{ content: { parts: [{ text: "Because." }] } }] }));
    await generateExplanation(prompt);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`);
    expect(String(url)).not.toContain(FAKE_KEY);
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe(FAKE_KEY);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("sends the prompt, low thinking and no temperature", async () => {
    fetchMock.mockResolvedValue(reply({ candidates: [{ content: { parts: [{ text: "Because." }] } }] }));
    await generateExplanation(prompt);

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.systemInstruction.parts[0].text).toBe(prompt.system);
    expect(body.contents[0].parts[0].text).toBe(prompt.user);
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "low" });
    expect(body.generationConfig).not.toHaveProperty("temperature");
  });

  it("returns the text, skipping thought parts", async () => {
    fetchMock.mockResolvedValue(
      reply({
        candidates: [{ content: { parts: [{ text: "Let me think…", thought: true }, { text: "Bin goes " }, { text: "with ich." }] } }],
      }),
    );
    await expect(generateExplanation(prompt)).resolves.toBe("Bin goes with ich.");
  });

  it("never calls Gemini without a key", async () => {
    vi.stubEnv("AI_API_KEY", "");
    await expect(generateExplanation(prompt)).rejects.toEqual(new AiUnavailableError("missing key"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["a rate limit (429)", () => reply({ error: { status: "RESOURCE_EXHAUSTED" } }, 429), "rate limited"],
    ["a server error (500)", () => reply({ error: {} }, 500), "status 500"],
    ["an empty candidate list", () => reply({ candidates: [] }), "empty reply"],
    ["a blocked reply with no text", () => reply({ candidates: [{ finishReason: "SAFETY" }] }), "empty reply"],
    ["a reply that isn't JSON", () => new Response("oops", { status: 200 }), "empty reply"],
  ])("turns %s into AiUnavailableError", async (_name, makeResponse, reason) => {
    fetchMock.mockResolvedValue(makeResponse());
    await expect(generateExplanation(prompt)).rejects.toEqual(new AiUnavailableError(reason));
  });

  it("turns a timeout into AiUnavailableError", async () => {
    fetchMock.mockRejectedValue(new DOMException("The operation timed out.", "TimeoutError"));
    await expect(generateExplanation(prompt)).rejects.toEqual(new AiUnavailableError("timeout"));
  });

  it("turns a network failure into AiUnavailableError", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(generateExplanation(prompt)).rejects.toEqual(new AiUnavailableError("network"));
  });
});
