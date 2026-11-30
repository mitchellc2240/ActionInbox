import { localDate, taskDueDate } from "./deadlines";
import type { listTaskPlans } from "./workspace-db";

export function offsetDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function buildOverview(plans: Awaited<ReturnType<typeof listTaskPlans>>, today: string, zone: string) {
  const start = offsetDate(today, -((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7));
  const end = offsetDate(start, 7);
  let pendingPlans = 0;
  let completedToday = 0;
  let completedWeek = 0;
  let earlierCompletions = 0;
  const recentlyCompleted: { title: string; planId: string; at: string; archived: boolean }[] = [];
  const open = plans.flatMap((plan) => {
    if (!plan.archived_at && plan.tasks.some((task) => task?.review === "pending")) pendingPlans++;
    return plan.tasks.flatMap((task, index) => {
      if (!task || task.review === "pending") return [];
      if (plan.completed[index]) {
        const timestamp = plan.completed_at[index];
        if (!timestamp || !Number.isFinite(Date.parse(timestamp))) { earlierCompletions++; return []; }
        const date = localDate(new Date(timestamp), zone);
        if (date === today) completedToday++;
        if (date >= start && date < end) {
          completedWeek++;
          recentlyCompleted.push({ title: task.title, planId: plan.id, at: timestamp, archived: Boolean(plan.archived_at) });
        }
        return [];
      }
      if (plan.archived_at) return [];
      return [{ ...task, planId: plan.id, planTitle: plan.title, assignedBy: plan.assigned_by, index, date: taskDueDate(task, plan.saved_on) }];
    });
  });
  const byDueDate = (a: typeof open[number], b: typeof open[number]) =>
    (a.date ?? "9999").localeCompare(b.date ?? "9999") ||
    ({ urgent: 0, medium: 1, low: 2 }[a.priority ?? "low"] - { urgent: 0, medium: 1, low: 2 }[b.priority ?? "low"]) || a.title.localeCompare(b.title);
  open.sort(byDueDate);
  const dueToday = open.filter((task) => task.date === today);
  const overdue = open.filter((task) => task.date && task.date < today);
  const week = open.filter((task) => task.date && task.date >= start && task.date < end);
  const undated = open.filter((task) => !task.date);
  const priorities = [...overdue, ...dueToday];
  recentlyCompleted.sort((a, b) => b.at.localeCompare(a.at));
  return { start, end, open, dueToday, overdue, week, undated, priorities, pendingPlans, completedToday, completedWeek, earlierCompletions, recentlyCompleted,
    days: Array.from({ length: 7 }, (_, index) => {
      const date = offsetDate(start, index);
      return { date, count: week.filter((task) => task.date === date).length };
    }) };
}
