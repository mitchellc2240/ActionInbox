"use client";

import { useRef, useState } from "react";
import { OfficeScript } from "./office-script";

export function OutlookTaskpane() {
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<Office.Dialog | null>(null);

  function send() {
    const item = Office.context.mailbox?.item;
    if (!item || !item.body || typeof item.subject !== "string") return setMessage("Open an email in Outlook first.");
    if (!Office.context.requirements.isSetSupported("DialogApi", "1.2")) return setMessage("Update Outlook to a version that supports Dialog API 1.2, or paste the email in your workspace.");
    if (dialogRef.current) return setMessage("Finish or close the current ActionInbox window first.");
    setBusy(true);
    setMessage("Reading the selected email…");
    item.body.getAsync(Office.CoercionType.Text, (body) => {
      if (body.status !== Office.AsyncResultStatus.Succeeded) { setBusy(false); return setMessage("Could not read this email. Try opening it in a separate Outlook window."); }
      const from = item.from;
      const text = `From: ${from?.displayName || ""} <${from?.emailAddress || ""}>\nSubject: ${item.subject}\n\n${body.value}`;
      if (text.length > 12000) { setBusy(false); return setMessage("This email exceeds 12,000 characters. Copy the relevant section into your workspace instead."); }
      Office.context.ui.displayDialogAsync(`${window.location.origin}/outlook/import`, { height: 80, width: 65, displayInIframe: false }, (result) => {
        if (result.status !== Office.AsyncResultStatus.Succeeded) { setBusy(false); return setMessage("Could not open ActionInbox. Allow the Outlook dialog and try again."); }
        const dialog = result.value;
        dialogRef.current = dialog;
        dialog.addEventHandler(Office.EventType.DialogMessageReceived, (event) => {
          if (!("message" in event) || event.origin !== window.location.origin || event.message !== "actioninbox-ready") return;
          dialog.messageChild(JSON.stringify({ type: "selected-email", text }), { targetOrigin: window.location.origin });
          setMessage("Review the selected email in ActionInbox, then choose Analyze email.");
        });
        dialog.addEventHandler(Office.EventType.DialogEventReceived, () => { dialogRef.current = null; setBusy(false); setMessage("Select another email whenever you are ready."); });
      });
    });
  }
  return <>
    <OfficeScript ready={() => setReady(Boolean(Office.context.mailbox?.item))} failed={() => setMessage("Could not load Outlook. Check your network or open the add-in from Outlook.")} />
    <p>Open an email, then send it to your Pro workspace for review. Only the selected email is read; your mailbox is never monitored.</p>
    <button type="button" disabled={!ready || busy} onClick={send}>Send to ActionInbox</button>
    {!ready && <p>Install this add-in in Outlook and open a message to enable the button.</p>}
    {message && <p role="status">{message}</p>}
  </>;
}
