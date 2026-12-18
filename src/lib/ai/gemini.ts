// The only place that talks to Gemini (DECISIONS.md §11). Server only: the key
// comes from AI_API_KEY and is sent in a header, never in a URL or to the browser.

/**
 * The Gemini model. Change it here and nowhere else. Checked against Google's
 * model list on 2026-12-18: Flash-Lite answered in about 1 s on the free tier,
 * while gemini-3.8-flash took 35–60 s or more, too slow for a tap-and-wait button.
 */
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

/** How long to wait for Gemini before giving up. */
export const AI_TIMEOUT_MS = 10_000;

const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

/** Gemini can't help right now: no key, a timeout, an error status, a rate limit or an empty reply. */
export class AiUnavailableError extends Error {
  constructor(readonly reason: string) {
    super(`AI unavailable: ${reason}`);
  }
}

export type AiPrompt = { system: string; user: string };

type GeminiReply = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

/** Asks Gemini for a short piece of text. Throws AiUnavailableError on any failure. */
export async function generateExplanation(prompt: AiPrompt): Promise<string> {
  const key = process.env.AI_API_KEY;
  if (!key) throw new AiUnavailableError("missing key");

  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: prompt.system }] },
        contents: [{ role: "user", parts: [{ text: prompt.user }] }],
        // Gemini 3.x models think a little before answering and ignore temperature.
        // Thinking counts towards maxOutputTokens, hence the headroom.
        generationConfig: { maxOutputTokens: 1024, thinkingConfig: { thinkingLevel: "low" } },
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    throw new AiUnavailableError(timedOut ? "timeout" : "network");
  }

  if (!response.ok) {
    // 429 is Gemini's rate limit or quota (RESOURCE_EXHAUSTED).
    throw new AiUnavailableError(response.status === 429 ? "rate limited" : `status ${response.status}`);
  }

  const reply = (await response.json().catch(() => null)) as GeminiReply | null;
  const text = (reply?.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();
  if (!text) throw new AiUnavailableError("empty reply");
  return text;
}
