import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The 8-point spacing rule (CLAUDE.md, globals.css): every padding, margin,
// gap and space-* is 0, 8, 16, 24, 32, 40, 48 or 64 px. 4 px (step 1) is only
// for tiny spots: gaps such as icon to label, and padding inside badges, never
// margins. Sizes (w, h, size, min-h) and positions (top, left, inset) are not
// spacing and aren't checked here.

const SRC = path.resolve(__dirname, "../src");
const ALLOWED_STEPS = new Set(["0", "2", "4", "6", "8", "10", "12", "16"]);
const TINY_OK = /^(gap|gap-x|gap-y|p|px|py|pt|pb|pl|pr)$/; // where step 1 (4 px) may be used
const PROPERTY = "p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y";
// A class such as sm:-mt-4 or hover:gap-[12px]: optional variants, optional minus, property, value.
const CLASS = new RegExp(`(?<=^|[\\s"'\`{(])(?:[a-z0-9-]+:)*-?(${PROPERTY})-(\\[[^\\]\\s]+\\]|[0-9.]+|px)(?=$|[\\s"'\`})!])`, "g");

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "generated" ? [] : files(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

/** Pixel values in an arbitrary value such as [max(1rem,env(...))] or [24px]. */
function arbitraryPixels(value: string): number[] {
  return [...value.matchAll(/(-?[\d.]+)(px|rem)/g)].map(([, n, unit]) => Number(n) * (unit === "rem" ? 16 : 1));
}

export function violations(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(CLASS)) {
    const [whole, property, value] = match;
    if (value.startsWith("[")) {
      const pixels = arbitraryPixels(value);
      if (pixels.length === 0 || pixels.some((px) => px % 8 !== 0)) found.push(whole);
    } else if (value === "1") {
      if (!TINY_OK.test(property)) found.push(whole);
    } else if (!ALLOWED_STEPS.has(value)) {
      found.push(whole);
    }
  }
  return found;
}

describe("8-point spacing", () => {
  it("knows the rule", () => {
    expect(violations(`className="p-4 gap-1 sm:mt-8 -mx-2 pb-[max(1rem,env(safe-area-inset-bottom))]"`)).toEqual([]);
    expect(violations(`className="p-3 gap-1.5 mt-1 px-5 hover:py-[12px] px-[0.2em] space-y-5"`)).toEqual([
      "p-3",
      "gap-1.5",
      "mt-1",
      "px-5",
      "hover:py-[12px]",
      "px-[0.2em]",
      "space-y-5",
    ]);
  });

  it("every padding, margin and gap in src/ is on the scale", () => {
    const bad = files(SRC).flatMap((file) => violations(readFileSync(file, "utf8")).map((v) => `${path.relative(SRC, file)}: ${v}`));
    expect(bad).toEqual([]);
  });
});
