import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { listTaskPlans } from "@/lib/workspace-db";
import { localDate, formatCalendarDate } from "@/lib/deadlines";
import { userTimeZone } from "@/lib/time-zone";
import { buildOverview } from "@/lib/overview";
import { WorkspaceHeader } from "../workspace/workspace-header";
import { TaskCheckbox } from "../workspace/task-checkbox";
import styles from "./overview.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Overview", robots: { index: false } };
const noun = (count: number, word = "task") => `${count} ${word}${count === 1 ? "" : "s"}`;
const label = (date: string, options: Intl.DateTimeFormatOptions) => formatCalendarDate(new Date(`${date}T00:00:00Z`), options);

export default async function Overview({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const user = (await getAuth()?.getSession())?.data?.user;
  if (!user) redirect("/account");
  const [plans, zone, params] = await Promise.all([listTaskPlans(user.id, true).catch(() => null), userTimeZone(), searchParams]);
  const today = localDate(new Date(), zone);
  const data = plans ? buildOverview(plans, today, zone) : null;
  const weekMode = params.period === "week";
  const firstName = user.name?.trim().split(/\s+/)[0];
  const priorityList = data?.priorities.slice(0, 6) ?? [];
  const next = data?.open.find((task) => task.date && task.date > today);
  return <>
    <WorkspaceHeader email={user.email} name={user.name} current="overview" />
    <main id="main" className={`container ${styles.overview}`}>
      <div className={styles.heading}>
        <div><p className={styles.eyebrow}>{label(today, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h1>A little clarity for your day{firstName ? `, ${firstName}` : ""}.</h1>
          <p className={styles.subtitle}>Your priorities, upcoming deadlines, and progress in one place.</p>
        </div>
        <div className={styles.actions}><Link href="/workspace" className={styles.primary}>Analyze email</Link><Link href="/workspace?new=task#new-task">+ New task</Link></div>
      </div>
      {!data ? <p role="alert">Could not load your overview. Try refreshing. <Link href="/workspace">Open your workspace</Link></p> : <>
        <div className={styles.columns}>
          <section className={styles.panel} aria-labelledby="priorities-heading">
            <div className={styles.panelHeading}><h2 id="priorities-heading">Start here</h2><span className={styles.badge}>{data.dueToday.length} due today</span></div>
            {priorityList.length ? <ul className={styles.tasks}>{priorityList.map((task) => <li key={`${task.planId}-${task.index}`}>
              <TaskCheckbox planId={task.planId} index={task.index} title={task.title} done={false} />
              <div className={styles.taskBody}><Link href={`/workspace?plan=${task.planId}#plan-${task.planId}`} className={styles.taskTitle}>{task.title}</Link>
                <p>{task.assignedBy || "Your task"} · {task.planTitle || "Saved plan"}{task.deadline_suggested && " · Suggested date"}</p>
              </div>
              {task.date! < today && <span className={styles.overdue}>Overdue</span>}
            </li>)}</ul> : <div className={styles.empty}><h3>{data.open.length ? "Nothing due today." : "A clear start."}</h3>
              <p>{data.open.length ? "You have no overdue tasks or deadlines today." : "Analyze an email or create a task to build your plan."}</p>
              {next && <p>Next up: <Link href={`/workspace?plan=${next.planId}#plan-${next.planId}`}>{next.title}</Link> · {label(next.date!, { month: "short", day: "numeric" })}</p>}
            </div>}
            {data.priorities.length > 6 && <Link className={styles.more} href="/workspace/calendar">View all {data.priorities.length} tasks needing attention →</Link>}
            {data.undated.length > 0 && <p className={styles.note}><Link href="/workspace/calendar">{noun(data.undated.length)} without a due date</Link></p>}
          </section>
          <div className={styles.stack}>
            <section className={styles.panel} aria-labelledby="brief-heading">
              <div className={styles.panelHeading}><h2 id="brief-heading">Your brief</h2>
                <nav className={styles.period} aria-label="Brief period"><Link href="/overview" aria-current={!weekMode ? "page" : undefined}>Today</Link><Link href="/overview?period=week" aria-current={weekMode ? "page" : undefined}>This week</Link></nav>
              </div>
              <p className={styles.brief}><strong>{noun(weekMode ? data.week.length : data.dueToday.length)} {weekMode ? "due this week" : "due today"}.</strong>{" "}
                {data.overdue.length ? `${noun(data.overdue.length)} ${data.overdue.length === 1 ? "is" : "are"} overdue. Start with the earliest deadline.` : "No overdue tasks."}
                {weekMode ? ` You’ve completed ${noun(data.completedWeek)} this week.` : ` You’ve completed ${noun(data.completedToday)} today.`}
              </p>
              {next && <p className={styles.note}>Next deadline: {label(next.date!, { weekday: "short", month: "short", day: "numeric" })} · <Link href={`/workspace?plan=${next.planId}#plan-${next.planId}`}>{next.title}</Link></p>}
            </section>
            <section className={styles.panel} aria-labelledby="progress-heading">
              <h2 id="progress-heading">A little progress</h2>
              <p className={styles.brief}><strong>{noun(data.completedWeek)} completed this week.</strong></p>
              {data.recentlyCompleted.length > 0 ? <ul className={styles.completed}>{data.recentlyCompleted.slice(0, 3).map((task, index) => <li key={`${task.planId}-${index}`}><span aria-hidden="true">✓</span> <Link href={`/workspace?plan=${task.planId}${task.archived ? "&view=archived" : ""}#plan-${task.planId}`}>{task.title}</Link></li>)}</ul>
                : <p className={styles.note}>Check off a task to record your progress here.</p>}
              {data.earlierCompletions > 0 && <p className={styles.note}>{noun(data.earlierCompletions)} completed before completion dates were tracked. They aren’t included in the weekly count.</p>}
            </section>
          </div>
        </div>
        <section className={styles.panel} aria-labelledby="week-heading">
          <div className={styles.panelHeading}><h2 id="week-heading">The week ahead</h2><span className={styles.note}>{noun(data.week.length)} remaining · {label(data.start, { month: "short", day: "numeric" })}–{label(data.days[6].date, { month: "short", day: "numeric" })}</span></div>
          <div className={styles.week}>{data.days.map((day) => <Link key={day.date} href={`/workspace/calendar?month=${day.date.slice(0, 7)}#tasks-${day.date}`} className={styles.day} data-today={day.date === today || undefined} aria-label={`${label(day.date, { weekday: "long", month: "long", day: "numeric" })}, ${noun(day.count)} remaining`}>
            <span>{label(day.date, { weekday: "short", day: "numeric" })}</span><strong>{day.count ? noun(day.count) : "Clear"}</strong>
          </Link>)}</div>
        </section>
        <div className={styles.footer}><Link href="/workspace">{data.pendingPlans ? `${noun(data.pendingPlans, "plan")} with suggested tasks to review →` : "Open your workspace →"}</Link><Link href="/workspace?view=archived">Archived plans</Link></div>
      </>}
    </main>
  </>;
}
