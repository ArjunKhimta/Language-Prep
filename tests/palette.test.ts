import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every text colour the design uses on its background must be at least 4.5:1
// (WCAG AA). Colours are read from the real sources: our tokens in globals.css
// (hex) and Tailwind's built-in palette in its theme.css (oklch), so changing a
// colour later that breaks contrast fails here.

const ROOT = path.resolve(__dirname, "..");

function readTokens(file: string): Map<string, string> {
  const css = readFileSync(file, "utf8");
  const tokens = new Map<string, string>();
  for (const match of css.matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)) tokens.set(match[1], match[2].trim());
  return tokens;
}

// Ours win over Tailwind's, as in the built CSS.
const tokens = new Map([
  ...readTokens(path.join(ROOT, "node_modules/tailwindcss/theme.css")),
  ...readTokens(path.join(ROOT, "src/app/globals.css")),
]);

type Rgb = [number, number, number]; // linear sRGB, 0–1

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function parseColour(value: string): Rgb {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255)) as Rgb;
  }
  const oklch = value.match(/^oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)$/);
  if (oklch) {
    const [L, C, h] = [Number(oklch[1]) / 100, Number(oklch[2]), (Number(oklch[3]) * Math.PI) / 180];
    const a = C * Math.cos(h);
    const b = C * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const clamp = (x: number) => Math.min(1, Math.max(0, x));
    return [
      clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }
  throw new Error(`Can't read colour ${value}`);
}

function colour(name: string): Rgb {
  const value = tokens.get(name);
  if (!value) throw new Error(`No colour token --color-${name}`);
  return parseColour(value);
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Text at `alpha` opacity is blended onto the background first. */
function contrast(text: string, background: string, alpha = 1): number {
  const bg = colour(background);
  const fg = colour(text).map((c, i) => c * alpha + bg[i] * (1 - alpha)) as Rgb;
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// [text, background, where it's used, opacity]
const PAIRS: [string, string, string, number?][] = [
  // Page and cards
  ["stone-900", "cream", "headings and links on the page"],
  ["stone-600", "cream", "grey text on the page"],
  ["wine-700", "cream", "page titles, the logo's first word"],
  ["stone-500", "white", "captions on white cards"],
  ["stone-600", "white", "grey text on white cards"],
  ["stone-600", "stone-100", "locked lesson cards, the no-voice note"],
  ["stone-700", "stone-100", "the 'all caught up' note"],
  ["stone-700", "stone-200", "the 'coming soon' badge"],
  // Gold: actions only, never as text on the cream
  ["wine-900", "gold-500", "gold buttons, the current lesson's Start badge"],
  ["wine-900", "gold-400", "gold button hover, 'Prep' block on the cream"],
  ["wine-900", "gold-300", "the highlight block"],
  ["stone-900", "gold-50", "selected answers and the current lesson"],
  ["gold-400", "wine-600", "'Prep' on the wine header"],
  // Calm wine
  ["white", "wine-600", "the header, unit 1 strip, review badge"],
  ["white", "unit-blue", "unit 2 strip"],
  ["wine-700", "wine-50", "XP earned card"],
  ["wine-800", "wine-50", "out-of-hearts note"],
  ["wine-900", "wine-50", "out-of-hearts headline"],
  ["stone-800", "white", "calm secondary buttons, letter keys"],
  // Exercise types
  ["violet-800", "violet-50", "multiple choice label"],
  ["sky-800", "sky-50", "word bank label"],
  ["pink-800", "pink-50", "fill in the blank label"],
  ["cyan-800", "cyan-50", "listening label"],
  ["fuchsia-800", "fuchsia-50", "speaking label"],
  // Onboarding goals
  ["indigo-800", "indigo-50", "Casual goal card"],
  ["teal-800", "teal-50", "Regular goal card"],
  ["orange-800", "orange-50", "Serious goal card"],
  ["rose-800", "rose-50", "Intense goal card"],
  // Feedback stays green and red
  ["green-800", "green-50", "right answer sheet"],
  ["red-800", "red-50", "wrong answer sheet"],
  ["red-700", "red-50", "error messages"],
  // The Learn step: word cards, tip, match check, and the hint box
  ["stone-900", "white", "German on a word card"],
  ["wine-700", "white", "English on the back of a word card"],
  ["wine-700", "wine-50", "the der/die/das chip"],
  ["wine-600", "white", "'Grammar tip' label"],
  ["stone-900", "stone-100", "the tip's German example"],
  ["stone-600", "stone-100", "the tip example's English"],
  ["stone-800", "stone-100", "a hint that's been shown"],
  ["stone-700", "cream", "match check status"],
  // Weekly leaderboard
  ["stone-700", "gold-50", "'(you)' on your leaderboard row"],
  ["stone-600", "gold-50", "'XP' on your leaderboard row"],
  ["stone-800", "stone-100", "your rank badge on the path card"],
  // Speaking exercise
  ["stone-600", "stone-100", "'We heard' label"],
  ["stone-800", "stone-100", "what the browser heard"],
  ["stone-700", "stone-100", "the 'this browser can't listen' note"],
  ["red-700", "red-50", "a listening problem"],
  // Explain my mistake: a white card inside the red sheet
  ["stone-600", "white", "'Why it's wrong' label"],
  ["stone-800", "white", "the explanation"],
  ["stone-700", "white", "'Couldn't get an explanation' and limit notes"],
  // A met daily goal is a win, so it's green
  ["stone-700", "green-50", "goal met: XP count"],
  ["stone-600", "green-50", "goal met: note"],
  ["stone-900", "green-50", "goal met: heading"],
];

// Icons and bars need 3:1 against what's next to them (WCAG 1.4.11).
const GRAPHICS: [string, string, string][] = [
  ["white", "green-600", "check in the goal-met circle"],
  // Met means 100% (src/lib/game/daily-goal.ts), so no track shows: the bar sits on the green card.
  ["green-600", "green-50", "full goal bar on the goal-met card"],
  ["wine-500", "stone-100", "goal bar on its track"],
  ["wine-500", "stone-200", "lesson progress bar on its track"],
  ["wine-900", "gold-500", "check on a completed lesson"],
  ["gold-700", "white", "play icon on the current lesson"],
  ["wine-600", "white", "sparkle on the Explain my mistake button"],
  ["wine-600", "stone-100", "bulb beside a shown hint"],
  ["wine-900", "gold-500", "speaker button on a word card"],
  ["stone-600", "white", "spinner while an explanation loads"],
];

describe("palette contrast (WCAG AA, 4.5:1 for text)", () => {
  it.each(PAIRS)("%s on %s (%s)", (text, background, _where, alpha = 1) => {
    expect(contrast(text, background, alpha)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(GRAPHICS)("graphic: %s on %s (%s) is at least 3:1", (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });

  it("knows why grey text on the cream must be stone-600, not stone-500", () => {
    expect(contrast("stone-500", "cream")).toBeLessThan(4.5);
  });

  it("matches known WCAG values (black on white is 21:1)", () => {
    tokens.set("test-black", "#000000");
    expect(contrast("test-black", "white")).toBeCloseTo(21, 5);
  });
});
