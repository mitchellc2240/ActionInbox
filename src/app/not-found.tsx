import Link from "next/link";
import { PublicHeader, SiteFooter } from "@/components/site-chrome";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return <>
    <PublicHeader />
    <main id="main" className="container status-page">
      <p className="eyebrow">404</p>
      <h1>We couldn&apos;t find that page.</h1>
      <p>The link may be old, or the page may have moved.</p>
      <div className="status-actions">
        <Link className="button button-primary" href="/">Go to the homepage</Link>
        <Link className="text-link" href="/workspace">Open your workspace</Link>
      </div>
    </main>
    <SiteFooter />
  </>;
}
