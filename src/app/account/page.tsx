import Link from "next/link";
import { Icon } from "@/components/icon";
import { getAuth } from "@/lib/auth";
import { getAnalysisPreferences } from "@/lib/workspace-db";
import styles from "./account.module.css";
import { AccountForm } from "./account-form";
import { PreferencesForm } from "./preferences-form";
import { Subscription } from "./subscription";

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ billing?: string; session_id?: string }>;
}) {
  const params = await searchParams;
  const auth = getAuth();
  const { data: session } = auth ? await auth.getSession() : { data: null };
  const user = session?.user;
  const preferences = user ? await getAnalysisPreferences(user.id).catch(() => null) : null;
  const support = process.env.ACTIONINBOX_SUPPORT_EMAIL;

  return (
    <>
      <header className="site-header">
        <div className={`container ${styles.header}`}>
          <Link className="brand" href={user ? "/workspace" : "/"}>
            <span className="brand-icon"><Icon name="inbox" /></span>ActionInbox
          </Link>
          <Link href={user ? "/workspace" : "/"}>{user ? "← Workspace" : "← Home"}</Link>
        </div>
      </header>
      <main className={`container ${styles.account}`}>
        <div className={styles.heading}>
          <h1>{user ? "Account" : "Welcome to ActionInbox"}</h1>
          <p>{user ? "Your profile, plan, and AI preferences." : "Sign in or create an account to organize your email."}</p>
        </div>
        {user ? <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="preferences-heading">
          <h2 id="preferences-heading">AI preferences</h2>
          <p className={styles.description}>Personalize your next email analysis.</p>
          {preferences
            ? <PreferencesForm preferences={preferences} />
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
        </div> : <section className={`${styles.card} ${styles.login}`}>
          {auth ? <AccountForm /> : <p>Account setup is in progress.</p>}
        </section>}
        {support && <p className={styles.support}>Need help? <a href={`mailto:${support}`}>Contact support</a>.</p>}
      </main>
    </>
  );
}
