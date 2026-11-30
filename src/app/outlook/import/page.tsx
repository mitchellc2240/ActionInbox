import type { Metadata } from "next";
import Link from "next/link";
import { getAuth } from "@/lib/auth";
import { accountPlan } from "@/lib/account-plan";
import { monthlyUsage } from "@/lib/analysis-usage";
import { planOptions } from "@/lib/plan-options";
import { AccountForm } from "../../account/account-form";
import { ImportEmail } from "./import-email";
import styles from "../../account/account.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Review Outlook email", robots: { index: false } };
export default async function OutlookImport() {
  const user = (await getAuth()?.getSession())?.data?.user;
  const plan = user ? await accountPlan(user.id).catch(() => null) : null;
  const usage = user ? await monthlyUsage(user.id).catch(() => null) : null;
  return <main id="main" className={`container ${styles.account}`}><div className={styles.card}>
    <h1>Send to ActionInbox</h1>
    {!user ? <><p>Sign in to your ActionInbox account to review this email.</p><AccountForm returnTo="/outlook/import" /></>
      : !plan || !usage ? <p role="alert">Could not verify your account. Refresh and try again.</p>
      : plan.tier !== "pro" ? <p>Outlook import is included with Pro. <Link href="/account#compare-plans" target="_blank" rel="noopener noreferrer">Compare plans</Link>. After upgrading, close this window and send the email again.</p>
      : <><p>Review or remove private details before submitting. This uses one analysis from your monthly allowance.</p><ImportEmail remaining={Math.max(0, planOptions.pro.limit - usage.used)} limit={planOptions.pro.limit} /></>}
  </div></main>;
}
