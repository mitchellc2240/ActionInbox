"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main id="main" className="container status-page">
    <p className="eyebrow">Something went wrong</p>
    <h1>That didn&apos;t work.</h1>
    <p>Your saved plans are safe. Try again, or head back to your workspace.</p>
    <div className="status-actions">
      <button type="button" className="button button-primary" onClick={reset}>Try again</button>
      <Link className="text-link" href="/workspace">Back to workspace</Link>
    </div>
  </main>;
}
