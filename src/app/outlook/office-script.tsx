"use client";

import Script from "next/script";

export function OfficeScript({ ready, failed }: { ready: () => void; failed: () => void }) {
  return <Script src="https://appsforoffice.microsoft.com/lib/1/hosted/office.js" strategy="afterInteractive"
    onReady={() => { Office.onReady().then(ready).catch(failed); }} onError={failed} />;
}
