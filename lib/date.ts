const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Format a `Date` (local time) as `YYYY-MM-DD`. */
export function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parse `YYYY-MM-DD` into a local-midnight `Date`. */
export function fromDateStr(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function addDays(value: string, amount: number): string {
  const date = fromDateStr(value);
  date.setDate(date.getDate() + amount);
  return toDateStr(date);
}

/** Monday of the ISO week that contains `value`. */
export function weekStartOf(value: string): string {
  const date = fromDateStr(value);
  const offset = (date.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
  date.setDate(date.getDate() - offset);
  return toDateStr(date);
}

/** ISO-8601 week number and week-numbering year. */
export function isoWeek(value: string): { year: number; week: number } {
  const date = fromDateStr(value);
  const thursday = new Date(date.getTime());
  const offset = (date.getDay() + 6) % 7; // Monday = 0
  thursday.setDate(date.getDate() - offset + 3);

  const firstThursday = new Date(thursday.getFullYear(), 0, 4);
  const firstOffset = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstOffset + 3);

  const week =
    1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * DAY_MS));

  return { year: thursday.getFullYear(), week };
}

/** Stable identifier for the week a date belongs to, e.g. `2026-W49`. */
export function weekKey(value: string): string {
  const { year, week } = isoWeek(value);
  return `${year}-W${pad(week)}`;
}

/** Human label for a week, e.g. `Dec 8 – Dec 14`. */
export function weekLabel(weekStart: string): string {
  const start = fromDateStr(weekStart);
  const end = fromDateStr(addDays(weekStart, 6));
  if (start.getMonth() === end.getMonth()) {
    return `${MONTHS[start.getMonth()]} ${start.getDate()} – ${end.getDate()}`;
  }
  return `${MONTHS[start.getMonth()]} ${start.getDate()} – ${MONTHS[end.getMonth()]} ${end.getDate()}`;
}

/** Human label for a day, e.g. `Wed, Dec 10`. */
export function prettyDate(value: string): string {
  const date = fromDateStr(value);
  return `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

export function isWeekend(value: string): boolean {
  const day = fromDateStr(value).getDay();
  return day === 0 || day === 6;
}

/** Short label for chart axes, e.g. `We`. */
export function weekdayShort(value: string): string {
  return WEEKDAYS[fromDateStr(value).getDay()].slice(0, 2);
}

export function formatWeight(weight: number | null): string | null {
  if (weight === null) return null;
  return `${Number.isInteger(weight) ? weight : weight.toFixed(1)} kg`;
}
