"use client";

import { createContext, useContext, useActionState, useState, useEffect, useRef, type ReactNode } from "react";
import { bulkArchive } from "./plan-actions";
import styles from "./workspace.module.css";

const Selection = createContext<{ selected: string[]; toggle: (id: string) => void; pending: boolean } | null>(null);

export function PlanSelectCheckbox({ id, title }: { id: string; title: string }) {
  const selection = useContext(Selection);
  if (!selection) return null;
  return <input type="checkbox" className={styles.planSelect} aria-label={`Select ${title}`} disabled={selection.pending}
    checked={selection.selected.includes(id)} onChange={() => selection.toggle(id)} />;
}

export function SavedPlanList({ children, count, selectedPlan, ids, archived }: { children: ReactNode; count: number; selectedPlan: string | null; ids: string[]; archived: boolean }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [result, action, pending] = useActionState(bulkArchive, { error: false, message: "" });
  useEffect(() => { if (result.message && !result.error) setSelected([]); }, [result]);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.querySelectorAll<HTMLDetailsElement>("details[data-plan]").forEach((plan) => {
      plan.open = selectedPlan !== null && plan.id === `plan-${selectedPlan}`;
    });
  }, [selectedPlan]);

  function setExpanded(open: boolean) {
    list.current?.querySelectorAll<HTMLDetailsElement>("details[data-plan]").forEach((plan) => {
      plan.open = open;
    });
  }

  return (
    <Selection.Provider value={{ selected, pending, toggle: (id) => setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]) }}>
    <div ref={list}>
      {count > 0 && <form action={action} className={styles.bulkPlans}>
        {selected.map((id) => <input key={id} type="hidden" name="plan_id" value={id} />)}
        <button type="button" disabled={pending} onClick={() => setSelected(selected.length === ids.length ? [] : ids)}>{selected.length === ids.length ? "Deselect all" : "Select all on page"}</button>
        <button name="intent" value={archived ? "restore" : "archive"} disabled={pending || !selected.length}>{pending ? "Saving…" : archived ? `Restore selected (${selected.length})` : `Archive selected (${selected.length})`}</button>
      </form>}
      {result.message && <p role={result.error ? "alert" : "status"}>{result.message}</p>}
      {count > 0 && <div className={styles.planControls} role="group" aria-label="Expand or collapse saved plans">
        <button type="button" onClick={() => setExpanded(true)}>Expand all</button>
        <button type="button" onClick={() => setExpanded(false)}>Collapse all</button>
      </div>}
      {children}
    </div>
    </Selection.Provider>
  );
}
