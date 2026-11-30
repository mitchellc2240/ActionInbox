"use client";

import { useActionState, useState } from "react";
import { preferenceOptions, type AnalysisPreferences } from "@/lib/analysis-preferences";
import { savePreferences, type SaveResult } from "./preference-actions";
import styles from "./account.module.css";

const labels = {
  summary_length: "Summary length",
  task_scope: "Which actions to include",
  reply_tone: "Draft reply tone",
  reply_length: "Draft reply length", date_format: "Numeric date format", undated_tasks: "Tasks without a deadline",
} satisfies Record<keyof typeof preferenceOptions, string>;

export function PreferencesForm({ preferences, accountName }: { preferences: AnalysisPreferences; accountName: string }) {
  const [values, setValues] = useState<Record<keyof AnalysisPreferences, string>>(preferences);
  const [result, action, pending] = useActionState<SaveResult, FormData>(savePreferences, { status: "idle", message: "" });
  const [changed, setChanged] = useState(false);

  return (
    <form action={action} onReset={(event) => event.preventDefault()} onSubmit={() => setChanged(false)}>
      <fieldset disabled={pending}>
        {(["summary_length", "task_scope", "reply_tone", "reply_length"] as const).map((key) => (
          <label key={key}>
            {labels[key]}
            <select name={key} value={values[key]} onChange={(event) => {
              setValues({ ...values, [key]: event.target.value });
              setChanged(true);
            }}>
              {Object.entries(preferenceOptions[key]).map(([value, option]) => (
                <option key={value} value={value}>{option.label}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Reply sign-off (optional)
          <textarea name="reply_sign_off" rows={2} maxLength={160} placeholder={"Thanks,\nTaylor"}
            value={values.reply_sign_off} onChange={(event) => { setValues({ ...values, reply_sign_off: event.target.value }); setChanged(true); }} />
          <span className={styles.hint}>Added to the end of new draft replies.</span>
        </label>
        <label>Your name
          <input value={accountName} readOnly aria-describedby="account-name-hint" />
          <span id="account-name-hint" className={styles.hint}>From your account. Always included alongside any aliases when analyzing emails.</span>
        </label>
        <details className={styles.advanced}>
          <summary>Advanced preferences</summary>
          <div className={styles.advancedFields}>
            {([
              ["role_context", "Your role and context", "For example: student balancing assignments and club projects", 500],
              ["name_aliases", "Aliases (optional)", "For example: Mitch, MC", 200],
              ["writing_instructions", "Writing instructions", "For example: use bullets, avoid exclamation marks, never promise a completion date", 1000],
              ["priority_rules", "Priority rules", "For example: urgent for blockers or deadlines within 24 hours; low for optional follow-ups", 500],
            ] as const).map(([key, label, placeholder, maxLength]) => <label key={key} className={styles.field}>
              {label}<textarea name={key} rows={2} maxLength={maxLength} placeholder={placeholder} value={values[key]}
                onChange={(event) => { setValues({ ...values, [key]: event.target.value }); setChanged(true); }} />
            </label>)}
            <label className={styles.field}>Time zone (optional)
              <input name="time_zone" maxLength={100} placeholder="Automatic from your browser, or America/New_York" value={values.time_zone}
                onChange={(event) => { setValues({ ...values, time_zone: event.target.value }); setChanged(true); }} />
              <span className={styles.hint}>Used to resolve dates such as today and Friday.</span>
            </label>
            {(["date_format", "undated_tasks"] as const).map((key) => <label key={key} className={styles.field}>
              {labels[key]}<select name={key} value={values[key]} onChange={(event) => { setValues({ ...values, [key]: event.target.value }); setChanged(true); }}>
                {Object.entries(preferenceOptions[key]).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
              </select>
            </label>)}
            <label className={styles.field}>Suggested date: days from analysis
              <input type="number" name="suggestion_days" min={1} max={30} value={values.suggestion_days}
                onChange={(event) => { setValues({ ...values, suggestion_days: event.target.value }); setChanged(true); }} />
              <span className={styles.hint}>Only used when you choose to suggest missing dates. Suggestions are labeled for review.</span>
            </label>
          </div>
        </details>
        <button type="submit">{pending ? "Saving…" : "Save preferences"}</button>
      </fieldset>
      {result.message && (result.status === "error" || !changed) && <p role={result.status === "error" ? "alert" : "status"}>{result.message}</p>}
    </form>
  );
}
