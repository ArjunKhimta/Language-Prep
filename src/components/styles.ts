// Shared Tailwind class strings. Buttons and inputs are at least 48px tall,
// which keeps them easy to hit with a thumb, and inputs use 16px text so
// iOS Safari doesn't zoom in when they get focus.

export const primaryButton =
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-teal-600 px-5 text-base font-semibold text-white shadow-sm transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-50";

export const textInput =
  "block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30";
