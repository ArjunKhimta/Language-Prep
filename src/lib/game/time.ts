// "Today" in a user's own time zone (DECISIONS.md §8). Pure functions, no
// database, built on Intl only. Dates are calendar dates written "YYYY-MM-DD".

export type LocalDate = string; // "2026-12-18"

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function safeZone(timeZone: string | null | undefined): string {
  if (!timeZone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

/** The parts of the wall-clock time in `timeZone` at the instant `at`. */
function wallClock(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute"), second: get("second") };
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** The calendar date in `timeZone` at the instant `now`. An unknown zone counts as UTC. */
export function localDate(now: Date, timeZone: string | null | undefined): LocalDate {
  const { year, month, day } = wallClock(now, safeZone(timeZone));
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

function parse(date: LocalDate): [number, number, number] {
  const match = DATE_RE.exec(date);
  if (!match) throw new Error(`Not a date: ${date}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Calendar arithmetic: addDays("2026-12-31", 1) is "2027-01-01". */
export function addDays(date: LocalDate, days: number): LocalDate {
  const [year, month, day] = parse(date);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return `${pad(shifted.getUTCFullYear(), 4)}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/** Postgres DATE columns are read and written as midnight UTC of that calendar date. */
export function toDbDate(date: LocalDate): Date {
  const [year, month, day] = parse(date);
  return new Date(Date.UTC(year, month - 1, day));
}

export function fromDbDate(date: Date): LocalDate {
  return date.toISOString().slice(0, 10);
}

/**
 * The instant when the wall clock in `timeZone` shows `hour`:00 on `date`.
 * Used by the demo seed. Correct across daylight-saving changes; an hour that
 * doesn't exist that day (the clocks jump over it) moves forward.
 */
export function atLocalTime(date: LocalDate, hour: number, timeZone: string): Date {
  const zone = safeZone(timeZone);
  const [year, month, day] = parse(date);
  const wanted = Date.UTC(year, month - 1, day, hour);
  // Start from the wanted wall time read as UTC, then correct by the zone's
  // offset at that instant. Two passes settle daylight-saving edges.
  let guess = wanted;
  for (let i = 0; i < 2; i++) {
    const shown = wallClock(new Date(guess), zone);
    const shownMs = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute, shown.second);
    guess += wanted - shownMs;
  }
  return new Date(guess);
}
