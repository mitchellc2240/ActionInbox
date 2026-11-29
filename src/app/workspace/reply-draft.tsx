"use client";

import { useActionState, useState } from "react";
import { updateReplyDraft } from "./actions";
import styles from "./workspace.module.css";

export function ReplyDraft({ draft, planId }: { draft: string; planId: string }) {
  const [message, setMessage] = useState("");
  const [text, setText] = useState(draft);
  const unchanged = text.replace(/\r\n?/g, "\n") === draft.replace(/\r\n?/g, "\n");
  const [result, action, pending] = useActionState(updateReplyDraft.bind(null, planId), { message: "", error: false });

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Draft copied.");
    } catch {
      setMessage("Select the draft text and copy it manually.");
    }
  }

  return (
    <form action={action} className={styles.planSection}>
      <label htmlFor={`draft-${planId}`} className={styles.sectionTitle}>Draft reply</label>
      <textarea id={`draft-${planId}`} value={text} name="reply_draft" rows={7} maxLength={12000}
          onChange={(event) => { setText(event.target.value); setMessage(""); }} />
      <div className={styles.controlRow}>
        <button type="submit" disabled={pending || unchanged} className={styles.primary}>{pending ? "Saving…" : unchanged ? "Saved" : "Save draft"}</button>
        <button type="button" onClick={copy} disabled={!text.trim()}>Copy draft</button>
      </div>
      <p role="status" className={styles.muted}>{message || (result.message && !result.error && unchanged ? result.message : "")}</p>
      {result.error && <p role="alert">{result.message}</p>}
    </form>
  );
}
