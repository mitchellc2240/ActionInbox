"use client";

import { useState } from "react";
import { OfficeScript } from "../office-script";
import { EmailForm } from "../../workspace/email-form";

export function ImportEmail({ remaining, limit }: { remaining: number; limit: number }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  function ready() {
    Office.context.ui.addHandlerAsync(Office.EventType.DialogParentMessageReceived, (event) => {
      if (event.origin !== window.location.origin || event.message.length > 80000) return;
      try {
        const message = JSON.parse(event.message);
        if (message.type === "selected-email" && typeof message.text === "string" && message.text.length <= 12000) setText(message.text);
      } catch { setError("Could not read the selected email. Close this window and try again."); }
    }, (result) => {
      if (result.status !== Office.AsyncResultStatus.Succeeded) return setError("Open this page using the ActionInbox add-in inside Outlook.");
      Office.context.ui.messageParent("actioninbox-ready", { targetOrigin: window.location.origin });
    });
  }
  return <>
    <OfficeScript ready={ready} failed={() => setError("Could not load Outlook messaging. Close this window and try again.")} />
    {error && <p role="alert">{error}</p>}
    {text ? <EmailForm key={text} remaining={remaining} limit={limit} initialText={text} source="outlook" /> : <p>Waiting for your selected Outlook email…</p>}
  </>;
}
