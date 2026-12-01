"use client";

import { useState } from "react";

const email = `Hi Alex,

Please send the updated project brief by this Friday and upload the meeting notes to the shared folder. There is no deadline for uploading the notes yet.

If Friday is a problem, let me know.

Best regards,
Morgan Reed`;

export function ExampleEmail() {
  const [status, setStatus] = useState("");
  return <>
    <pre>{email}</pre>
    <button type="button" onClick={async () => {
      try { await navigator.clipboard.writeText(email); setStatus("Sample copied. Paste it into Workspace to try an analysis."); }
      catch { setStatus("Select and copy the sample text above, then paste it into Workspace."); }
    }}>Copy sample email</button>
    {status && <p role="status">{status}</p>}
  </>;
}
