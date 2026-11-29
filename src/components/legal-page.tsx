import { PublicHeader, SiteFooter } from "./site-chrome";

export function contactLine() {
  const support = process.env.ACTIONINBOX_SUPPORT_EMAIL;
  return support
    ? <>email <a href={`mailto:${support}`}>{support}</a></>
    : <>use the contact link on your Account page</>;
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <PublicHeader />
    <main id="main" className="container legal">
      <h1>{title}</h1>
      <p className="legal-updated">Last updated {updated}</p>
      {children}
    </main>
    <SiteFooter />
  </>;
}
