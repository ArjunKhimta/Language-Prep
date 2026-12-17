// Shared Tailwind class strings. Buttons and inputs are at least 48px tall,
// which keeps them easy to hit with a thumb, and inputs use 16px text so
// iOS Safari doesn't zoom in when they get focus.
//
// Buttons are "chunky": .btn-3d (globals.css) draws a solid edge underneath
// in the --btn-edge colour, and the button presses down onto it when tapped.

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-wine-600";

const chunky =
  "btn-3d inline-flex min-h-12 items-center justify-center rounded-2xl px-5 font-display text-lg font-extrabold tracking-wide disabled:cursor-not-allowed";

/** Gold with dark wine text (white on gold would be unreadable). */
export const primaryButton = `${chunky} w-full bg-gold-500 text-wine-900 [--btn-edge:var(--color-gold-600)] hover:bg-gold-400 disabled:bg-stone-200 disabled:text-stone-500 ${focusRing}`;

export const secondaryButton = `${chunky} border-2 border-stone-200 bg-white text-wine-700 [--btn-edge:var(--color-stone-200)] hover:bg-stone-50 disabled:text-stone-400 ${focusRing}`;

/** Continue after a right answer. */
export const correctButton = `${chunky} w-full bg-green-600 text-white [--btn-edge:var(--color-green-800)] hover:bg-green-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-green-700`;

/** Continue after a wrong answer, and other "leave" actions. */
export const wrongButton = `${chunky} w-full bg-red-600 text-white [--btn-edge:var(--color-red-800)] hover:bg-red-700 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-700`;

/** A tappable tile: answer options, word-bank words, goal choices. Add colours per state. */
export const tile = `btn-3d rounded-2xl border-2 bg-white transition disabled:cursor-default ${focusRing}`;

export const textInput =
  "block min-h-12 w-full rounded-xl border-2 border-stone-200 bg-white px-4 text-base text-stone-900 placeholder:text-stone-400 focus:border-wine-600 focus:outline-none focus:ring-3 focus:ring-wine-600/20";

/** Small uppercase label above a heading (unit names and the like). */
export const eyebrow = "font-display text-xs font-extrabold uppercase tracking-wider text-wine-600";
