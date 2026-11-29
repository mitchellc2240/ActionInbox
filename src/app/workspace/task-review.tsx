"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { acceptAll, changeTask } from "./actions";
import styles from "./workspace.module.css";

const undoSeconds = 5;

/** Accept or decline one suggested task. Declining waits a few seconds so it can be undone. */
export function TaskReview({ planId, index, title }: { planId: string; index: number; title: string }) {
  const [error, action, pending] = useActionState(changeTask.bind(null, planId, index), "");
  const [declining, setDeclining] = useState(false);

  useEffect(() => {
    if (!declining) return;
    const timer = setTimeout(() => {
      const form = new FormData();
      form.set("intent", "decline");
      startTransition(() => action(form));
    }, undoSeconds * 1000);
    return () => clearTimeout(timer);
  }, [declining, action]);

  useEffect(() => {
    if (error) setDeclining(false);
  }, [error]);

  if (declining) {
    return (
      <div className={styles.controlRow} role="status">
        <span className={styles.muted}>Declined.</span>
        <button type="button" disabled={pending} onClick={() => setDeclining(false)}>Undo</button>
      </div>
    );
  }

  return (
    <form action={action} className={styles.controlRow}>
      <button type="submit" name="intent" value="accept" disabled={pending} className={styles.accept}
        aria-label={`Accept: ${title}`}>{pending ? "Saving…" : "Accept"}</button>
      <button type="button" disabled={pending} onClick={() => setDeclining(true)} aria-label={`Decline: ${title}`}>Decline</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function AcceptAllForm({ planId, count }: { planId: string; count: number }) {
  const [error, action, pending] = useActionState(acceptAll.bind(null, planId), "");
  return (
    <form action={action} className={styles.controlRow}>
      <button type="submit" disabled={pending} className={styles.primary}>{pending ? "Accepting…" : `Accept all ${count}`}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
