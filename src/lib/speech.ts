// The browser's built-in German voice for listening exercises (DECISIONS.md §1).
// Browser-only: call these from event handlers and effects, never during render.

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

function pickGerman(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const lang = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace("_", "-");
  return voices.find((v) => lang(v) === "de-de") ?? voices.find((v) => lang(v).startsWith("de")) ?? null;
}

/**
 * Finds a German voice. Some browsers (Chrome, iOS Safari) load their voice
 * list after the page, so this waits for it, up to `timeoutMs`.
 */
export function findGermanVoice(timeoutMs = 1500): Promise<SpeechSynthesisVoice | null> {
  if (!speechSupported()) return Promise.resolve(null);
  const synth = window.speechSynthesis;
  const ready = pickGerman(synth.getVoices());
  if (ready) return Promise.resolve(ready);

  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      synth.removeEventListener("voiceschanged", onVoicesChanged);
      resolve(pickGerman(synth.getVoices()));
    };
    const onVoicesChanged = () => {
      if (pickGerman(synth.getVoices())) finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    synth.addEventListener("voiceschanged", onVoicesChanged);
  });
}

export function speakGerman(text: string, voice: SpeechSynthesisVoice | null, rate = 1): void {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel(); // stop anything still playing, so taps don't queue up
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang ?? "de-DE";
  if (voice) utterance.voice = voice;
  utterance.rate = rate;
  synth.speak(utterance);
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}

// ---------- Speech recognition, for speaking exercises (DECISIONS.md §10) ----------
//
// The browser's own recognition (Chrome, Edge, Safari; not Firefox), in German.
// Chrome sends the audio to Google and Safari to Apple to turn it into text.
// TypeScript's DOM types don't include it yet, so the parts used are typed here.

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [index: number]: RecognitionAlternative };
export type RecognitionResultEvent = { resultIndex: number; results: { length: number; [index: number]: RecognitionResult } };
type RecognitionErrorEvent = { error: string };

export type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionConstructor = new () => Recognition;

/** The browser's speech recognition, or null where there is none (Firefox, some in-app browsers). */
export function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Everything heard so far, and whether the last part is final. */
export function transcriptOf(event: RecognitionResultEvent): { text: string; final: boolean } {
  let text = "";
  let final = true;
  for (let i = 0; i < event.results.length; i++) {
    const result = event.results[i];
    text += result[0]?.transcript ?? "";
    final = result.isFinal;
  }
  return { text: text.replace(/\s+/g, " ").trim(), final };
}

export type ListenProblem = "blocked" | "no-speech" | "no-mic" | "network" | "failed";

/** Turns a recognition error code into what the learner is told, or null for a deliberate stop. */
export function listenProblem(error: string): ListenProblem | null {
  switch (error) {
    case "aborted":
      return null;
    case "not-allowed":
    case "service-not-allowed":
      return "blocked";
    case "no-speech":
      return "no-speech";
    case "audio-capture":
      return "no-mic";
    case "network":
      return "network";
    default:
      return "failed";
  }
}

/**
 * Listens for one German sentence. `onHeard` gets the text as it comes in, and
 * once more with `final` set. Returns the recognition so the caller can stop it,
 * or null when the browser can't listen.
 */
export function listenGerman(handlers: {
  onHeard: (text: string, final: boolean) => void;
  onProblem: (problem: ListenProblem) => void;
  onEnd: () => void;
}): Recognition | null {
  const Ctor = recognitionConstructor();
  if (!Ctor) return null;
  const recognition = new Ctor();
  recognition.lang = "de-DE";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    const { text, final } = transcriptOf(event);
    handlers.onHeard(text, final);
  };
  recognition.onerror = (event) => {
    const problem = listenProblem(event.error);
    if (problem) handlers.onProblem(problem);
  };
  recognition.onend = handlers.onEnd;
  recognition.start();
  return recognition;
}
