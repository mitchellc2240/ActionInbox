import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { listTaskPlans } from "@/lib/workspace-db";
import { WorkspaceHeader } from "../workspace-header";
import styles from "../workspace.module.css";
import calendar from "./calendar.module.css";
import { formatCalendarDate, monthKey, taskDueDate } from "@/lib/deadlines";
import { userToday } from "@/lib/time-zone";
import { AgendaList } from "./agenda-list";
import { matchesTaskFilter, parseTaskFilter, taskFilters, type TaskFilter } from "./task-filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Calendar", robots: { index: false } };

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function CalendarPage({ searchParams }: {
  searchParams: Promise<{ month?: string | string[]; filter?: string | string[] }>;
}) {
  const auth = getAuth();
  const session = auth ? (await auth.getSession()).data : null;
  if (!session?.user) redirect("/account");

  const [plans, today, { month, filter }] = await Promise.all([
    listTaskPlans(session.user.id).catch(() => null),
    userToday(),
    searchParams,
  ]);
  const activeFilter = parseTaskFilter(filter);
  const currentMonth = today.slice(0, 7);
  const chosenMonth = typeof month === "string" && /^(19\d{2}|2\d{3})-(0[1-9]|1[0-2])$/.test(month) ? month : null;
  const selectedMonth = chosenMonth ?? currentMonth;
  const first = new Date(`${selectedMonth}-01T00:00:00Z`);
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const monthName = formatCalendarDate(first, { month: "long", year: "numeric" });
  const dayCount = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const tasks = (plans ?? []).flatMap((plan) => plan.tasks.flatMap((task, index) => task && task.review !== "pending" ? [{
    title: task.title, deadlineSuggested: task.deadline_suggested, priority: task.priority, index, planId: plan.id, planTitle: plan.title, assignedBy: plan.assigned_by, done: Boolean(plan.completed[index]),
    date: taskDueDate(task, plan.saved_on),
    deadline: task.due_date === null ? null : task.deadline,
  }] : []));
  const visibleTasks = tasks.filter((task) => matchesTaskFilter(task, activeFilter, today));
  const calendarHref = (target: string | null, nextFilter: TaskFilter) => ({
    pathname: "/workspace/calendar",
    query: {
      ...(target && { month: target }),
      ...(nextFilter !== "all" && { filter: nextFilter }),
    },
  });
  const byDate = new Map<string, typeof tasks>();
  const undated: typeof tasks = [];
  for (const task of visibleTasks) {
    if (!task.date) {
      undated.push(task);
      continue;
    }
    const day = byDate.get(task.date) ?? [];
    day.push(task);
    byDate.set(task.date, day);
  }
  const agenda = [...byDate.entries()]
    .filter(([date]) => !chosenMonth || date.startsWith(chosenMonth))
    .sort(([a], [b]) => a.localeCompare(b));
  const listTitle = chosenMonth
    ? `${activeFilter === "all" ? "Tasks" : `${taskFilters[activeFilter]} tasks`} in ${monthName}`
    : activeFilter === "all" ? "All tasks" : `${taskFilters[activeFilter]} tasks`;

  return (
    <>
      <WorkspaceHeader email={session.user.email} name={session.user.name} current="calendar" />
      <main id="main" className={`container ${styles.workspace}`}>
        <h1>Calendar</h1>
        <p className={styles.subtitle}>Due dates for the tasks you&apos;ve accepted.</p>
        {!plans ? <p className={calendar.error} role="alert">Could not load your tasks. Try again shortly.</p> : (
          <>
            <nav className={calendar.filters} aria-label="Filter tasks">
              {Object.entries(taskFilters).map(([key, title]) => (
                <Link key={key} href={calendarHref(chosenMonth, key as TaskFilter)}
                  aria-current={key === activeFilter ? "page" : undefined}>{title}</Link>
              ))}
            </nav>
            <div className={calendar.layout}>
              <section className={`${styles.panel} ${calendar.section}`} aria-labelledby="month-heading">
                <div className={calendar.monthHeader}>
                  <h2 id="month-heading">{monthName}</h2>
                  <nav className={calendar.monthLinks} aria-label="Calendar months">
                    {selectedMonth !== "1900-01" && <Link href={calendarHref(monthKey(new Date(Date.UTC(year, monthIndex - 1, 1))), activeFilter)} aria-label="Previous month">←</Link>}
                    <Link href={calendarHref(null, activeFilter)} aria-current={!chosenMonth ? "true" : undefined}>Today</Link>
                    {selectedMonth !== "2999-12" && <Link href={calendarHref(monthKey(new Date(Date.UTC(year, monthIndex + 1, 1))), activeFilter)} aria-label="Next month">→</Link>}
                  </nav>
                </div>
                <div className={calendar.monthScroll} tabIndex={0} role="region" aria-label={`${monthName} task calendar`}>
                <div className={calendar.grid}>
                  {weekdays.map((day) => <div key={day} className={calendar.weekday} aria-hidden="true">{day}</div>)}
                  {Array.from({ length: first.getUTCDay() }, (_, index) => <div key={`blank-${index}`} aria-hidden="true" />)}
                  {Array.from({ length: dayCount }, (_, index) => {
                    const day = index + 1;
                    const date = `${selectedMonth}-${String(day).padStart(2, "0")}`;
                    const due = byDate.get(date);
                    const isToday = date === today;
                    const label = `${formatCalendarDate(new Date(`${date}T00:00:00Z`), { weekday: "long", month: "long", day: "numeric" })}${isToday ? ", today" : ""}`;
                    return (
                      <div key={date} className={calendar.day} data-today={isToday || undefined} aria-label={label}>
                        <div className={calendar.dayHeader}>
                          <span aria-current={isToday ? "date" : undefined}>{day}</span>
                          {!!due?.length && <a href={`#tasks-${date}`} aria-label={`${label}, ${due.length} tasks`}><small>{due.length}</small></a>}
                        </div>
                        {!!due?.length && <ul className={calendar.dayTasks}>
                          {due.map((task) => <li key={`${task.planId}-${task.index}`}>
                            <Link href={`/workspace?plan=${task.planId}#plan-${task.planId}`}
                              className={calendar.dayTask} data-done={task.done || undefined} data-priority={task.priority || undefined}
                              title={`${task.title}${task.assignedBy ? ` · Assigned by ${task.assignedBy}` : ""}${task.deadlineSuggested ? " · Suggested date" : ""}${task.done ? " · Completed" : ""}`}>
                              {task.done ? "✓ " : ""}{task.title}
                            </Link>
                          </li>)}
                        </ul>}
                      </div>
                    );
                  })}
                </div>
                </div>
              </section>
              <section className={`${styles.panel} ${calendar.section}`} aria-labelledby="tasks-heading">
                <div className={calendar.listHeader}>
                  <h2 id="tasks-heading">{listTitle}</h2>
                  {chosenMonth && <Link href={calendarHref(null, activeFilter)}>Show all months</Link>}
                </div>
                {activeFilter === "overdue" && <p className={styles.note}>Open tasks with a due date before today.</p>}
                {!tasks.length && <p className={calendar.empty}>No tasks yet. Accept suggested tasks in your <Link href="/workspace">workspace</Link> to see them here.</p>}
                {!!tasks.length && !agenda.length && !undated.length && <p className={calendar.empty}>No {activeFilter === "all" ? "" : `${taskFilters[activeFilter].toLowerCase()} `}tasks{chosenMonth ? ` in ${monthName}` : ""}.</p>}
                <AgendaList key={`${activeFilter}-${chosenMonth}`} dated={agenda} undated={undated} today={today} />
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}
