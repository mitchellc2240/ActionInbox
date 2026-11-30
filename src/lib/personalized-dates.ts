import { calendarDate } from "./deadlines";

export function personalizedDate(deadline: string | null, today: string, format: "mdy" | "dmy") {
  const normalized = format === "dmy" && deadline
    ? deadline.replace(/\b(\d{1,2})\/(\d{1,2})(?=\/|\b)/g, "$2/$1") : deadline;
  return calendarDate(normalized, today);
}

export function proposedDate(today: string, days: string) {
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date.toISOString().slice(0, 10);
}
