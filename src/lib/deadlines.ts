const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const weekdayPrefixes = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const weekdayPattern = "sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?";
const numberWords: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
/** Month-day deadlines without a year stay in the past (overdue) when they fall within this many days before the reference date. */
const pastWindowDays = 60;

export function validTimeZone(value: unknown) {
  if (typeof value !== "string" || !value || value.length > 100) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return "UTC";
  }
}

export function localDate(date: Date, timeZone = "UTC") {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: validTimeZone(timeZone), year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

function dateKey(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

function addDays(key: string, days: number) {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function normalize(deadline: string) {
  return deadline.trim()
    .replace(/^(?:(?:due|by|on|before|until|no later than)\s+|(?:eod|cob|end of (?:the )?day|close of business)\s+)+/i, "")
    .replace(/\s+(?:at\s+)?(?:\d{1,2}:\d{2}\s*(?:[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?|noon|midnight)(?:\s+[A-Z]{2,5})?$/i, "")
    .replace(/\s+(?:eod|cob|end of (?:the )?day|close of business|morning|afternoon|evening|night)$/i, "")
    .replace(/[.,]$/, "")
    .replace(new RegExp(`^(?:${weekdayPattern})\\.?,?\\s+(?=\\d|[a-z]+\\.?\\s+\\d)`, "i"), "")
    .trim();
}

function relativeDays(text: string, anchor: Date) {
  const weekday = new RegExp(`^(?:(this|next|upcoming)\\s+)?(${weekdayPattern})\\.?$`, "i").exec(text);
  if (weekday) {
    const target = weekdayPrefixes.indexOf(weekday[2].slice(0, 3).toLowerCase());
    return weekday[1]?.toLowerCase() === "next"
      ? 7 - ((anchor.getUTCDay() + 6) % 7) + ((target + 6) % 7)
      : (target - anchor.getUTCDay() + 7) % 7;
  }
  if (/^today$/i.test(text)) return 0;
  if (/^tomorrow$/i.test(text)) return 1;
  if (/^(?:the\s+)?end of (?:the |this )?week$|^eow$/i.test(text)) return (5 - anchor.getUTCDay() + 7) % 7;
  if (/^(?:the\s+)?end of (?:the |this )?month$|^eom$/i.test(text)) {
    return new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0)).getUTCDate() - anchor.getUTCDate();
  }
  const interval = /^in\s+(\d{1,3}|[a-z]+)\s+(days?|weeks?)$/i.exec(text);
  if (interval) {
    const count = /^\d+$/.test(interval[1]) ? Number(interval[1]) : numberWords[interval[1].toLowerCase()];
    if (count) return count * (/^week/i.test(interval[2]) ? 7 : 1);
  }
  return null;
}

/**
 * Resolves deadline wording to a YYYY-MM-DD date. Relative wording ("Friday", "in two weeks") needs the
 * reference date the email was analyzed on. "Friday" means the upcoming Friday (today included); "next Friday"
 * means Friday of the following Monday-based week.
 */
export function calendarDate(deadline: string | null | undefined, reference?: string) {
  const text = deadline ? normalize(deadline) : "";
  if (!text) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) return dateKey(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const anchor = reference ? new Date(`${reference}T00:00:00Z`) : null;
  const hasAnchor = Boolean(reference && anchor && Number.isFinite(anchor.getTime()));
  if (hasAnchor && reference && anchor) {
    const days = relativeDays(text, anchor);
    if (days !== null) return addDays(reference, days);
  }

  const monthFirst = /^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i.exec(text);
  const dayFirst = /^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]+)\.?(?:,?\s+(\d{4}))?$/i.exec(text);
  const numeric = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(text);
  if (!monthFirst && !dayFirst && !numeric) return null;
  const name = (monthFirst?.[1] ?? dayFirst?.[2] ?? "").toLowerCase();
  const month = numeric ? Number(numeric[1]) : months.findIndex(
    (value) => [value.toLowerCase(), value.slice(0, 3).toLowerCase()].includes(name === "sept" ? "sep" : name),
  ) + 1;
  if (month < 1) return null;
  const day = Number(monthFirst?.[2] ?? dayFirst?.[1] ?? numeric?.[2]);
  const year = (monthFirst ?? dayFirst ?? numeric)?.[3];
  if (year) return dateKey(Number(year), month, day);
  if (!hasAnchor || !reference || !anchor) return null;
  const earliest = addDays(reference, -pastWindowDays);
  for (let offset = -1; offset <= 4; offset++) {
    const candidate = dateKey(anchor.getUTCFullYear() + offset, month, day);
    if (candidate && candidate >= earliest) return candidate;
  }
  return null;
}

export function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

export function formatCalendarDate(date: Date, options: Intl.DateTimeFormatOptions) {
  return date.toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

export function taskDueDate(task: { deadline: string | null; due_date?: string | null }, reference: string) {
  return task.due_date === undefined ? calendarDate(task.deadline, reference) : task.due_date;
}

export function formatDueDate(date: string) {
  return formatCalendarDate(new Date(`${date}T00:00:00Z`), { month: "short", day: "numeric", year: "numeric" });
}
