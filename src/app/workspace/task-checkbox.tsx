"use client";

import { useOptimistic, useState, useTransition } from "react";
import { updateTask } from "./actions";
import styles from "./workspace.module.css";

/** Completion checkbox for a saved task, with an optimistic update and an inline error. */
export function TaskCheckbox({ planId, index, title, done }: { planId: string; index: number; title: string; done: boolean }) {
  const [checked, setChecked] = useOptimistic(done);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggle(next: boolean) {
    setError("");
    startTransition(async () => {
      setChecked(next);
      const failure = await updateTask(planId, index, next).catch(() => "Could not update this task. Try again.");
      if (failure) setError(failure);
    });
  }

  return (
    <>
      <label className={styles.checkbox}>
        <input type="checkbox" checked={checked} disabled={pending}
          aria-label={`Completed: ${title}`}
          onChange={(event) => toggle(event.currentTarget.checked)} />
      </label>
      {error && <p className={styles.rowError} role="alert">{error}</p>}
    </>
  );
}
