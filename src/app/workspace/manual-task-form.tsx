"use client";

import { useActionState } from "react";
import { saveManualTask } from "./plan-actions";
import { taskPriorities } from "@/lib/task-priorities";
import styles from "./workspace.module.css";

export function ManualTaskForm({ planId = null, initiallyOpen = false }: { planId?: string | null; initiallyOpen?: boolean }) {
  const [result, action, pending] = useActionState(saveManualTask.bind(null, planId), { error: false, message: "" });
  return <details id={planId ? undefined : "new-task"} className={styles.manualTask} open={initiallyOpen || undefined}>
    <summary>{planId ? "+ Add a task" : "+ New task or plan"}</summary>
    <form action={action} onReset={(event) => event.preventDefault()}>
      <fieldset disabled={pending} className={styles.manualFields}>
        <label>Task title<input name="title" required maxLength={200} placeholder="What needs to be done?" /></label>
        {!planId && <label>Plan name (optional)<input name="plan_name" maxLength={200} placeholder="For example: Personal projects" /></label>}
        <label>Due date (optional)<input name="due_date" type="date" min="1900-01-01" max="2999-12-31" /></label>
        <label>Priority<select name="priority" defaultValue=""><option value="">No priority</option>{Object.entries(taskPriorities).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        {!planId && <label>Notes (optional)<textarea name="notes" maxLength={2000} rows={3} /></label>}
        <button type="submit">{pending ? "Saving…" : "Create task"}</button>
        {!planId && <p className={styles.muted}>Manual tasks do not use your AI analysis allowance. Add more tasks inside the saved plan.</p>}
      </fieldset>
      {result.message && <p role={result.error ? "alert" : "status"}>{result.message}</p>}
    </form>
  </details>;
}
