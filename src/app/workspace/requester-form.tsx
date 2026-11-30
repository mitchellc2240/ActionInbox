"use client";

import { useActionState } from "react";
import { updateRequester } from "./actions";
import styles from "./workspace.module.css";

export function RequesterForm({ planId, name }: { planId: string; name: string }) {
  const [result, action, pending] = useActionState(updateRequester.bind(null, planId), { message: "", error: false });

  return (
    <details className={styles.taskEditor}>
      <summary>{name ? "Edit requester" : "Add requester"}</summary>
      <form action={action} className={styles.taskEditorForm}>
        <label>Assigned by
          <input key={name} name="assigned_by" defaultValue={name} placeholder="Name from the email signature" maxLength={200} />
        </label>
        <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save requester"}</button>
        {result.message && <p role={result.error ? "alert" : "status"}>{result.message}</p>}
      </form>
    </details>
  );
}
