import type { Metadata } from "next";
import Link from "next/link";
import styles from "../../account/account.module.css";

export const metadata: Metadata = { title: "Set up Outlook", robots: { index: false } };
export default function OutlookSetup() {
  return <main id="main" className={`container ${styles.account}`}><section className={styles.card}>
    <h1>ActionInbox for Outlook</h1>
    <p>Pro includes a selected-email add-in. You choose an email in Outlook, open Send to ActionInbox, review the text, and analyze it in your workspace.</p>
    <h2>Install the add-in</h2>
    <ol>
      <li><a href="/outlook-manifest.xml" download>Download the ActionInbox add-in manifest</a>.</li>
      <li>In Outlook, open Apps / Get add-ins, then My add-ins. Under Custom add-ins, choose Add from file and select the manifest.</li>
      <li>If Custom add-ins is unavailable, ask your Microsoft 365 administrator to install this manifest through Integrated apps. Work and school accounts may block custom add-ins.</li>
      <li>Open an email, choose Send to ActionInbox from your apps, then click Send to ActionInbox. Sign in to your Pro account in the dialog.</li>
      <li>Review or remove private details, then click Analyze email. Each analysis uses your existing monthly allowance.</li>
    </ol>
    <p>This integration needs an Outlook version supporting Dialog API 1.2. Installation and compatibility must be verified in your Outlook account. It reads only the selected message and does not monitor your mailbox or send replies.</p>
    <p><a href="https://learn.microsoft.com/en-us/office/dev/add-ins/outlook/sideload-outlook-add-ins-for-testing" target="_blank" rel="noopener noreferrer">Microsoft’s installation guide</a> · <Link href="/account#compare-plans">Your plan</Link> · <Link href="/workspace">Workspace</Link> · <Link href="/privacy">Privacy</Link></p>
  </section></main>;
}
