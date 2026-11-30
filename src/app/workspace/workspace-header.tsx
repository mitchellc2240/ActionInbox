import Link from "next/link";
import { Icon } from "@/components/icon";
import styles from "./workspace.module.css";
import { TimeZoneSync } from "./time-zone-sync";

const tabs = [
  { key: "overview", href: "/overview", label: "Overview" },
  { key: "workspace", href: "/workspace", label: "Workspace" },
  { key: "calendar", href: "/workspace/calendar", label: "Calendar" },
] as const;

export function WorkspaceHeader({ email, name, current }: { email: string; name?: string | null; current: (typeof tabs)[number]["key"] | "account" }) {
  const parts = (name?.trim() || email.split("@")[0]).split(/[\s._-]+/).filter(Boolean);
  const initials = (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) || "A").toUpperCase();
  return (
    <header className="site-header app-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <TimeZoneSync />
      <div className={`container ${styles.header}`}>
        <Link href="/overview" className="brand" aria-label="ActionInbox overview">
          <span className="brand-icon"><Icon name="inbox" /></span>ActionInbox
        </Link>
        <Link href="/account" className={styles.accountIcon} aria-label={`Account for ${name || email}`} aria-current={current === "account" ? "page" : undefined} title={`${name || "Account"} · ${email}`}>
          <span aria-hidden="true">{initials}</span>
        </Link>
        <nav className={styles.tabs} aria-label="Workspace navigation">
          {tabs.map((tab) => (
            <Link key={tab.key} href={tab.href} aria-current={current === tab.key ? "page" : undefined}>{tab.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
