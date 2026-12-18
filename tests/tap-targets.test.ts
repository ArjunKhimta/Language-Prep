import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Every button and link in the app is at least 48px tall (CLAUDE.md: tap
// targets stay at least 48px, `min-h-12`). Like tests/spacing.test.ts, this
// reads the source: each <button>, <Link> and <a> must have min-h-12 or more,
// size-12 or more, or h-12 or more in its classes, either written there or in a
// shared style it uses (primaryButton, tile, chip …), or an inline minHeight of 48+.

const SRC = path.join(process.cwd(), "src");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (name === "generated") return [];
    if (statSync(full).isDirectory()) return files(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}

/** Opening tags of buttons and links, with their line numbers. */
function tags(source: string): { tag: string; line: number }[] {
  const found: { tag: string; line: number }[] = [];
  for (const match of source.matchAll(/<(button|Link|a)\b/g)) {
    let depth = 0;
    let end = match.index + match[0].length;
    for (; end < source.length; end++) {
      const char = source[end];
      if (char === "{") depth++;
      else if (char === "}") depth--;
      else if (char === ">" && depth === 0) break;
    }
    found.push({ tag: source.slice(match.index, end + 1), line: source.slice(0, match.index).split("\n").length });
  }
  return found;
}

/** `const name = "..."` and `export const name = \`...\`` declarations, by name. */
function constants(source: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of source.matchAll(/(?:export\s+)?const\s+(\w+)\s*=\s*("[^"]*"|`[^`]*`)/g)) map.set(match[1], match[2]);
  return map;
}

const shared = constants(readFileSync(path.join(SRC, "components/styles.ts"), "utf8"));

/**
 * The tag's classes plus the text of every style constant it names, followed
 * a few levels deep (primaryButton uses chunky, chip uses tile and size …).
 * Names inside conditions count too: `${good ? correctButton : wrongButton}`.
 */
function expand(text: string, local: Map<string, string>): string {
  let out = text;
  const seen = new Set<string>();
  for (let pass = 0; pass < 4; pass++) {
    for (const name of new Set(out.match(/\b[A-Za-z_]\w*\b/g) ?? [])) {
      const value = local.get(name) ?? shared.get(name);
      if (value && !seen.has(name)) {
        seen.add(name);
        out += ` ${value}`;
      }
    }
  }
  return out;
}

const TALL_ENOUGH = /(?:^|[\s"`:])(?:min-h|size|h)-(\d+)(?=[\s"`]|$)/g;

function isTallEnough(classes: string): boolean {
  if (/minHeight:\s*(\d+)/.test(classes) && Number(/minHeight:\s*(\d+)/.exec(classes)![1]) >= 48) return true;
  return [...classes.matchAll(TALL_ENOUGH)].some((match) => Number(match[1]) >= 12);
}

describe("tap targets (at least 48px)", () => {
  const checked: string[] = [];
  const tooSmall: string[] = [];
  for (const file of files(SRC)) {
    const source = readFileSync(file, "utf8");
    const local = constants(source);
    for (const { tag, line } of tags(source)) {
      const where = `${path.relative(process.cwd(), file)}:${line}`;
      checked.push(where);
      if (!isTallEnough(expand(tag, local))) tooSmall.push(where);
    }
  }

  it("finds the app's buttons and links", () => {
    expect(checked.length).toBeGreaterThan(40);
  });

  it("gives every button and link at least 48px of height", () => {
    expect(tooSmall).toEqual([]);
  });

  it("would catch a small one", () => {
    expect(isTallEnough(expand('<button className="min-h-11 px-4">', new Map()))).toBe(false);
    expect(isTallEnough(expand('<button className="px-4 py-2">', new Map()))).toBe(false);
    expect(isTallEnough(expand("<button className={primaryButton}>", new Map()))).toBe(true);
    expect(isTallEnough(expand("<button className={`${chip} x`}>", new Map([["chip", '"min-h-12 px-4"']])))).toBe(true);
    expect(isTallEnough('<button className="size-12">')).toBe(true);
    expect(isTallEnough('<button className="size-10">')).toBe(false);
  });
});
