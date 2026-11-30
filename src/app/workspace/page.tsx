import { monthlyUsage } from "@/lib/analysis-usage";
import { accountPlan } from "@/lib/account-plan";
import { planOptions } from "@/lib/plan-options";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { getPlan, listPlans, plansPerPage, type SavedPlan } from "@/lib/workspace-db";
import styles from "./workspace.module.css";
import { EmailForm } from "./email-form";
import { ReplyDraft } from "./reply-draft";
import { WorkspaceHeader } from "./workspace-header";
import { DeletePlanForm } from "./delete-plan-form";
import { TaskEditor } from "./task-editor";
import { AcceptAllForm, TaskReview } from "./task-review";
import { TaskCheckbox } from "./task-checkbox";
import { taskPriorities } from "@/lib/task-priorities";
import { calendarDate, formatDueDate, taskDueDate } from "@/lib/deadlines";
import { userToday } from "@/lib/time-zone";
import { ManualTaskForm } from "./manual-task-form";
import { PlanSelectCheckbox, SavedPlanList } from "./saved-plan-list";
import { RequesterForm } from "./requester-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Workspace", robots: { index: false } };

const planIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function PlanCard({ plan, open, today }: { plan: SavedPlan; open: boolean; today: string }) {
  const overallDate = plan.result.assignment_due_date ?? calendarDate(plan.result.assignment_deadline ?? null, plan.saved_on);
  const tasks = plan.result.tasks.flatMap((task, index) => task ? [{ ...task, index }] : []);
  const suggestions = tasks.filter((task) => task.review === "pending");
  const accepted = tasks.filter((task) => task.review !== "pending");
  const openCount = accepted.filter((task) => !plan.completed[task.index]).length;

  return (
    <div className={styles.selectablePlan}>
    <PlanSelectCheckbox id={plan.id} title={plan.result.assignment_title || "Untitled plan"} />
    <details id={`plan-${plan.id}`} className={styles.plan} open={open || undefined} data-plan>
      <summary>
        <span className={styles.planTitle}>
          {plan.result.assignment_title ?? "Email plan"}
          <span className={styles.assignedBy}>{plan.result.source === "manual" ? "Created by" : "Assigned by"} · {plan.result.assigned_by || "Not recorded"}</span>
        </span>
        <span className={styles.planMeta}>
          <span>Saved {formatDueDate(plan.saved_on)}</span>
          {plan.archived_at && <span>Archived</span>}
          {accepted.length > 0 && <span>{openCount === 0 ? "All done" : `${openCount} open ${openCount === 1 ? "task" : "tasks"}`}</span>}
          {suggestions.length > 0 && <span className={styles.reviewBadge}>{suggestions.length} to review</span>}
        </span>
      </summary>
      <section className={styles.planSection} aria-label={plan.result.source === "manual" ? "Plan notes" : "Email summary"}>
        <h3 className={styles.sectionTitle}>{plan.result.source === "manual" ? "Notes" : "Summary"}</h3>
        <p>{plan.result.summary || "No notes added."}</p>
        {plan.result.source !== "manual" && <RequesterForm planId={plan.id} name={plan.result.assigned_by ?? ""} />}
        {plan.result.assignment_deadline && <p className={styles.overall}>
          <strong>Overall due date</strong> · {overallDate ? formatDueDate(overallDate) : plan.result.assignment_deadline}
        </p>}
      </section>
      {suggestions.length > 0 && <section className={`${styles.planSection} ${styles.reviewSection}`} aria-label="Suggested tasks">
        <div className={styles.sectionHeader}>
          <div>
            <h3 className={styles.sectionTitle}>Review suggested tasks</h3>
            <p className={styles.muted}>Accepted tasks go to your task list and Calendar.</p>
          </div>
          {suggestions.length > 1 && <AcceptAllForm planId={plan.id} count={suggestions.length} />}
        </div>
        <ul className={styles.planTasks}>
          {suggestions.map((task) => {
            const date = taskDueDate(task, plan.saved_on);
            const deadline = date ? formatDueDate(date) : task.deadline;
            return <li key={task.index}>
              <div className={styles.taskText}>
                <strong className={styles.taskTitle}>{task.title}</strong>
                {deadline && <span className={styles.taskMeta}>{task.deadline_suggested ? "Suggested date · " : "Due "}{deadline}</span>}
              </div>
              <TaskReview planId={plan.id} index={task.index} title={task.title} />
            </li>;
          })}
        </ul>
      </section>}
      <section className={styles.planSection} aria-label="Saved tasks">
        <h3 className={styles.sectionTitle}>Tasks</h3>
        {accepted.length ? <ul className={styles.planTasks}>
          {accepted.map((task) => {
            const done = Boolean(plan.completed[task.index]);
            const date = taskDueDate(task, plan.saved_on);
            const deadline = date ? formatDueDate(date) : task.due_date === null ? null : task.deadline;
            const overdue = !done && date !== null && date < today;
            return <li key={task.index} className={styles.taskRow}>
              <TaskCheckbox planId={plan.id} index={task.index} title={task.title} done={done} />
              <div className={styles.taskText}>
                <strong className={`${styles.taskTitle} ${done ? styles.done : ""}`}>{task.title}</strong>
                <span className={styles.taskMeta}>
                  {deadline && <span data-overdue={overdue || undefined}>{task.deadline_suggested ? "Suggested date · " : overdue ? "Overdue · " : "Due "}{deadline}</span>}
                  {task.priority && <span className={styles.priority} data-priority={task.priority}>{taskPriorities[task.priority]}</span>}
                </span>
                <TaskEditor planId={plan.id} index={task.index} dueDate={date} priority={task.priority} />
              </div>
            </li>;
          })}
        </ul> : <p className={styles.muted}>{suggestions.length ? "Accept a suggestion to add it here." : "No tasks in this plan."}</p>}
      </section>
      {!plan.archived_at && <ManualTaskForm planId={plan.id} />}
      {plan.result.source !== "manual" && <ReplyDraft draft={plan.result.reply_draft} planId={plan.id} />}
      <DeletePlanForm planId={plan.id} />
    </details>
    </div>
  );
}

export default async function WorkspacePage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; page?: string | string[]; plan?: string | string[]; view?: string | string[]; new?: string | string[] }>;
}) {
  const auth = getAuth();
  const { data: session } = auth ? await auth.getSession() : { data: null };
  if (!session?.user) redirect("/account");
  const userId = session.user.id;
  const params = await searchParams;
  const archived = params.view === "archived";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const requestedPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 10_000 ? requestedPage : 1;
  const selected = typeof params.plan === "string" && planIdPattern.test(params.plan) ? params.plan : null;
  const [plans, usage, currentPlan, today] = await Promise.all([
    listPlans(userId, query, page, archived).catch(() => null),
    monthlyUsage(userId).catch(() => null),
    accountPlan(userId).catch(() => null),
    userToday(),
  ]);
  const visible = plans?.slice(0, plansPerPage) ?? [];
  const candidate = selected && plans && !visible.some((plan) => plan.id === selected)
    ? await getPlan(userId, selected).catch(() => null)
    : null;
  const pinned = candidate && Boolean(candidate.archived_at) === archived ? candidate : null;
  const listed = [...(pinned ? [pinned] : []), ...visible];
  const hasNext = Boolean(plans && plans.length > plansPerPage && page < 10_000);
  const openId = selected;

  return (
    <>
      <WorkspaceHeader email={session.user.email} name={session.user.name} current="workspace" />
      <main id="main" className={`container ${styles.workspace}`}>
        <h1>Your workspace</h1>
        <p className={styles.subtitle}>Turn an email into a summary, next steps, and a draft reply.</p>
        <div className={styles.columns}>
          <section className={styles.panel} aria-label="Analyze an email">
            {plans && currentPlan && usage && process.env.OPENAI_API_KEY
              ? <EmailForm remaining={usage && currentPlan ? Math.max(0, planOptions[currentPlan.tier].limit - usage.used) : null} limit={currentPlan ? planOptions[currentPlan.tier].limit : 20} />
              : <p role="alert">Email analysis is temporarily unavailable. Try again shortly.</p>}
            <ManualTaskForm initiallyOpen={params.new === "task"} />
            <p id="analysis-note" className={styles.note}>
              Remove passwords and other private details first. Emails are sent to OpenAI for analysis and aren&apos;t stored;
              only the resulting plan is saved to your account. <Link href="/privacy">Privacy</Link>
            </p>
          </section>
          <section className={styles.panel} aria-labelledby="plans-heading">
            <h2 id="plans-heading">{archived ? "Archived plans" : "Saved plans"}</h2>
            <nav className={styles.archiveTabs} aria-label="Plan view">
              <Link href="/workspace" aria-current={!archived ? "page" : undefined}>Active</Link>
              <Link href="/workspace?view=archived" aria-current={archived ? "page" : undefined}>Archived</Link>
            </nav>
            {archived && <p className={styles.muted}>Archived plans stay saved and are hidden from Calendar. Select plans to restore them.</p>}
            <form action="/workspace" className={styles.search} role="search">
              {archived && <input type="hidden" name="view" value="archived" />}
              <input aria-label="Search saved plans" placeholder="Search titles, summaries and tasks" name="q" type="search" defaultValue={query} maxLength={120} />
              <button type="submit">Search</button>
              {query && <Link href="/workspace">Clear</Link>}
            </form>
            {!plans && <p role="alert">Could not load your saved plans. Try again shortly.</p>}
            <SavedPlanList key={`${archived}-${page}-${query}`} count={listed.length} selectedPlan={selected} ids={listed.map((plan) => plan.id)} archived={archived}>
              {pinned && <PlanCard plan={pinned} open today={today} />}
              {plans?.length === 0 && !pinned && <div className={styles.empty}>
                {query
                  ? <p>No plans match &ldquo;{query}&rdquo;.</p>
                  : page > 1
                    ? <p>No more plans. <Link href="/workspace">Back to the newest</Link></p>
                    : <>
                      <p><strong>{archived ? "No archived plans." : "No plans yet."}</strong></p>
                      <p>{archived ? "Archive plans from the Active view to tidy up your workspace." : <>Paste an email on the left. You&apos;ll get a summary, suggested tasks with due dates, and a draft reply here.</>}</p>
                    </>}
              </div>}
              {visible.map((plan) => <PlanCard key={plan.id} plan={plan} open={plan.id === openId} today={today} />)}
            </SavedPlanList>
            {(page > 1 || hasNext) && <nav className={styles.pager} aria-label="Saved plan pages">
              {page > 1 ? <Link href={{ pathname: "/workspace", query: { ...(query && { q: query }), ...(archived && { view: "archived" }), page: page - 1 } }}>← Newer</Link> : <span />}
              <span className={styles.muted}>Page {page}</span>
              {hasNext ? <Link href={{ pathname: "/workspace", query: { ...(query && { q: query }), ...(archived && { view: "archived" }), page: page + 1 } }}>Older →</Link> : <span />}
            </nav>}
          </section>
        </div>
      </main>
    </>
  );
}
