import type { Metadata } from "next";
import Link from "next/link";
import { OutlookTaskpane } from "./taskpane";
import styles from "../account/account.module.css";

export const metadata: Metadata = { title: "Outlook add-in", robots: { index: false } };
export default function OutlookPage() {
  return <main id="main" className={`container ${styles.account}`}>
    <div className={styles.card}><h1>ActionInbox for Outlook</h1><OutlookTaskpane />
      <p className={styles.terms}>Requires Pro. Email text is sent to OpenAI only when you choose Analyze email. <Link href="/privacy">Privacy</Link></p>
    </div>
  </main>;
}
