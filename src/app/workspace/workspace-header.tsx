import Link from "next/link";
import { Icon } from "@/components/icon";
import styles from "./workspace.module.css";
import { TimeZoneSync } from "./time-zone-sync";

const tabs = [
  { key: "workspace", href: "/workspace", label: "Workspace" },
  { key: "calendar", href: "/workspace/calendar", label: "Calendar" },
  { key: "account", href: "/account", label: "Account" },
] as const;

export function WorkspaceHeader({ email, current }: { email: string; current: (typeof tabs)[number]["key"] }) {
  return (
    <header className="site-header app-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <TimeZoneSync />
      <div className={`container ${styles.header}`}>
        <Link href="/workspace" className="brand" aria-label="ActionInbox workspace">
          <span className="brand-icon"><Icon name="inbox" /></span>ActionInbox
        </Link>
        <span className={styles.signedIn} title={email}>Signed in as <strong>{email}</strong></span>
        <nav className={styles.tabs} aria-label="Workspace navigation">
          {tabs.map((tab) => (
            <Link key={tab.key} href={tab.href} aria-current={current === tab.key ? "page" : undefined}>{tab.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
