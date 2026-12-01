import Link from "next/link";
import { Icon } from "./icon";

export function Brand({ href = "/" }: { href?: string }) {
  return <Link className="brand" href={href} aria-label="ActionInbox home">
    <span className="brand-icon"><Icon name="inbox" /></span>ActionInbox<span className="brand-period">.</span>
  </Link>;
}

export function PublicHeader({ sections = false }: { sections?: boolean }) {
  return <header className="site-header">
    <div className="container header-row">
      <Brand />
      <nav className="header-nav" aria-label="Main navigation">
        {sections && <>
          <a className="nav-link" href="#how-it-works">How it works</a>
          <a className="nav-link" href="#pricing">Pricing</a>
          <a className="nav-link" href="#faq">FAQ</a>
        </>}
        <Link className="nav-link" href="/help">Help</Link>
        <Link className="nav-link nav-signin" href="/account">Sign in</Link>
        <Link className="nav-cta" href="/account?mode=signup">Get started <Icon name="arrow" /></Link>
      </nav>
    </div>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer container">
    <div>
      <Brand />
      <p>Clarity for the work ahead.</p>
    </div>
    <nav className="footer-links" aria-label="Footer">
      <Link href="/help">Help</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/account">Sign in</Link>
    </nav>
    <div className="footer-credit">
      <p>Created by <strong>Mitchell Cesanek</strong></p>
      <span>© {new Date().getFullYear()} ActionInbox · Public beta</span>
    </div>
  </footer>;
}
