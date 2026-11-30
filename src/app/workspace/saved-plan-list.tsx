"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./workspace.module.css";

export function SavedPlanList({ children, count, selectedPlan }: { children: ReactNode; count: number; selectedPlan: string | null }) {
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
    <div ref={list}>
      {count > 0 && <div className={styles.planControls} role="group" aria-label="Expand or collapse saved plans">
        <button type="button" onClick={() => setExpanded(true)}>Expand all</button>
        <button type="button" onClick={() => setExpanded(false)}>Collapse all</button>
      </div>}
      {children}
    </div>
  );
}
