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
