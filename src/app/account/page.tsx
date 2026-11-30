import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/components/site-chrome";
import { getAuth } from "@/lib/auth";
import { getAnalysisPreferences } from "@/lib/workspace-db";
import { WorkspaceHeader } from "../workspace/workspace-header";
import styles from "./account.module.css";
import { AccountForm } from "./account-form";
import { PreferencesForm } from "./preferences-form";
import { Subscription } from "./subscription";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account", robots: { index: false } };

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ billing?: string; session_id?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const auth = getAuth();
  const { data: session } = auth ? await auth.getSession() : { data: null };
  const user = session?.user;
  const preferences = user ? await getAnalysisPreferences(user.id).catch(() => null) : null;
  const support = process.env.ACTIONINBOX_SUPPORT_EMAIL;
  const supportLine = support && <p className={styles.support}>Need help? <a href={`mailto:${support}`}>Contact support</a>.</p>;

  if (!user) {
    const signup = params.mode === "signup";
    return (
      <>
        <header className="site-header">
          <div className={`container ${styles.header}`}>
            <Brand />
            <Link href="/">← Back to home</Link>
          </div>
        </header>
        <main id="main" className={`container ${styles.auth}`}>
          <div className={styles.authIntro}>
            <h1>{signup ? "Create your free account" : "Welcome back"}</h1>
            <p>{signup ? "Turn your next email into a summary, tasks and a draft reply. Includes 20 analyses per month on Free." : "Sign in to your ActionInbox workspace."}</p>
          </div>
          <section className={`${styles.card} ${styles.login}`} aria-label={signup ? "Create an account" : "Sign in"}>
            {auth ? <AccountForm initialMode={signup ? "signup" : "signin"} /> : <p>Account setup is in progress. Please check back shortly.</p>}
          </section>
          {supportLine}
        </main>
      </>
    );
  }

  return (
    <>
      <WorkspaceHeader email={user.email} name={user.name} current="account" />
      <main id="main" className={`container ${styles.account}`}>
        <div className={styles.heading}>
          <h1>Account</h1>
          <p>Your profile, subscription, and AI preferences.</p>
        </div>
        <div className={styles.columns}>
          <section className={styles.card} aria-labelledby="preferences-heading">
            <h2 id="preferences-heading">AI preferences</h2>
            <p className={styles.description}>These apply to your next analysis. Saved plans don&apos;t change.</p>
            {preferences
              ? <PreferencesForm preferences={preferences} accountName={user.name || ""} />
              : <p role="alert">Could not load your preferences. Try again shortly.</p>}
          </section>
          <div className={styles.rightColumn}>
            <section className={styles.card} aria-label="Your profile">
              <AccountForm email={user.email} name={user.name} />
            </section>
            <div className={`${styles.card} ${styles.subscription}`}>
              <Subscription userId={user.id} status={params.billing} sessionId={params.session_id} />
            </div>
          </div>
        </div>
        <div className={`${styles.card} ${styles.subscription} ${styles.planSection}`}>
          <Subscription userId={user.id} view="comparison" />
        </div>
        {supportLine}
      </main>
    </>
  );
}
