import { calendarDate } from "./deadlines";
import { isTaskPriority } from "./task-priorities";

export function parseManualTask(form: FormData) {
  const title = form.get("title");
  const date = form.get("due_date");
  const priority = form.get("priority");
  if (typeof title !== "string" || !title.trim() || title.length > 200 ||
    typeof date !== "string" || (date && (!/^(19\d{2}|2\d{3})-\d{2}-\d{2}$/.test(date) || calendarDate(date) !== date)) ||
    (priority !== "" && !isTaskPriority(priority))) return null;
  return { title: title.trim(), due_date: date || null, deadline: null,
    priority: isTaskPriority(priority) ? priority : null, review: "accepted" as const };
}
