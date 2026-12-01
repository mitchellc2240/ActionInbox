import type { Metadata } from "next";
import Link from "next/link";
import { getAuth } from "@/lib/auth";
import { planOptions } from "@/lib/plan-options";
import { PublicHeader, SiteFooter } from "@/components/site-chrome";
import { WorkspaceHeader } from "../workspace/workspace-header";
import { ExampleEmail } from "./example-email";
import styles from "./help.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Help & getting started", description: "Learn how to turn emails into clear summaries, tasks, due dates, and editable reply drafts with ActionInbox." };

export default async function Help() {
  const user = (await getAuth()?.getSession().catch(() => null))?.data?.user;
  const support = process.env.ACTIONINBOX_SUPPORT_EMAIL;
  return <>
    {user ? <WorkspaceHeader email={user.email} name={user.name} current="help" /> : <PublicHeader />}
    <main id="main" className={`container ${styles.help}`}>
      <header className={styles.intro}>
        <p className={styles.eyebrow}>A little help getting started</p>
        <h1>From an email to a clear next step.</h1>
        <p>ActionInbox turns emails you provide into a short summary, suggested tasks, due dates, and an editable reply draft. Keep what matters, organize it on your Calendar, and track your progress.</p>
        <div className={styles.actions}><Link className={styles.primary} href={user ? "/workspace" : "/account?mode=signup"}>{user ? "Open Workspace" : "Create a free account"}</Link><Link href="#try-it">Try a sample email</Link></div>
      </header>
      <nav className={styles.contents} aria-label="Help topics"><a href="#first-plan">Your first plan</a><a href="#find-things">Finding your way</a><a href="#preferences">AI preferences</a><a href="#plans">Plans & limits</a><a href="#questions">Common questions</a></nav>
      <section id="first-plan" className={styles.section}>
        <h2>Your first plan, in four steps</h2>
        <ol className={styles.steps}>
          <li><strong>Bring an email.</strong> In Workspace, paste the email text, including the sender’s name or signature. You can also paste, drop, or attach a screenshot. Remove passwords and private details first.</li>
          <li><strong>Choose Analyze email.</strong> ActionInbox creates a summary, suggested tasks, deadlines when identifiable, and a reply draft. The resulting plan is saved to your account.</li>
          <li><strong>Review the suggestions.</strong> Accept the tasks you want, decline the rest, or use Accept all. Accepted tasks appear on Calendar. Add or correct dates and priorities as needed.</li>
          <li><strong>Take the next step.</strong> Edit and copy the draft reply into your email app. Check off completed tasks. Your Daily brief shows what needs attention and the progress you’ve recorded.</li>
        </ol>
      </section>
      <section id="try-it" className={styles.section}>
        <h2>Try it without using a real email</h2>
        <p>This fictional sample includes one dated task, one undated task, and a conditional follow-up. Copy it into Workspace and review what ActionInbox finds.</p>
        <ExampleEmail />
        <p>The draft reply should address Morgan. “Let me know if Friday is a problem” is conditional and should not become a required task. Friday is resolved from the date you analyze it, using your time-zone preference.</p>
      </section>
      <section id="find-things" className={styles.section}>
        <h2>Finding your way around</h2>
        <dl className={styles.features}>
          <div><dt>Overview</dt><dd>Your Daily brief: tasks due today, overdue work, the week ahead, and recorded completions. Switch Your brief between Today and This week. Older completions without dates are listed separately.</dd></div>
          <div><dt>Workspace</dt><dd>Analyze emails, search saved plans, review suggested tasks, and edit replies. Plans start collapsed; use Expand all or Collapse all to scan them.</dd></div>
          <div><dt>Calendar</dt><dd>Accepted tasks appear on their due dates. Browse months or filter open, overdue, or completed tasks. Undated tasks appear under No due date.</dd></div>
          <div><dt>Your initials</dt><dd>The circular initials icon in the header opens Account. View your plan, monthly usage, billing, and AI preferences there.</dd></div>
        </dl>
        <h3>Create tasks of your own</h3><p>Use <Link href="/workspace?new=task#new-task">New task or plan</Link> to add a title, optional plan name, due date, priority, and notes. Open an existing active plan and choose Add a task to group more work together. Manual tasks are accepted immediately and do not use analyses.</p>
        <h3>Tidy up with archives</h3><p>Select plans using their checkboxes, then choose Archive selected. Select all on page selects the currently displayed plans. Archived plans stay stored and their tasks leave Calendar. Open Archived, select plans, and choose Restore selected to bring them back. Permanent deletion is a separate action inside a plan.</p>
      </section>
      <section id="preferences" className={styles.section}>
        <h2>Make the AI more useful to you</h2>
        <p>In <Link href="/account">Account</Link>, set summary length, task scope, reply tone, length, and sign-off. Advanced preferences let you add your role, aliases, writing instructions, priority rules, time zone, and date format.</p>
        <ul><li>Your account name is always included. Aliases supplement it; the initials suggestion is based on your own name and is only added when you choose it and save.</li><li>Automatic time zone follows the device you’re using. Choose a named zone to use that zone when interpreting relative dates.</li><li>Choose whether undated tasks stay undated or receive a clearly labeled suggested date for review.</li><li>Save preferences before your next analysis. Existing saved plans do not change when preferences change.</li></ul>
      </section>
      <section id="plans" className={styles.section}>
        <h2>Plans and usage limits</h2>
        <div className={styles.planGrid}>{Object.entries(planOptions).map(([key, plan]) => <article key={key}><h3>{plan.name}</h3><p><strong>${plan.price.toFixed(2)}</strong> / month</p><p>{plan.limit} analyses per month</p>{key === "pro" && <p>Includes the <Link href="/outlook/setup">Outlook selected-email add-in</Link>; installation and Outlook compatibility are required.</p>}</article>)}</div>
        <p>All plans include summaries, tasks, Calendar, editable replies, manual tasks, and AI preferences. One email or screenshot analysis uses one allowance. Failed analyses are not counted. Opening saved plans, completing tasks, archiving, and creating manual tasks do not use analyses.</p>
        <p>Allowances reset on the first of each month at midnight UTC and do not roll over. This reset is separate from your subscription renewal date. The beta also has a shared daily capacity limit, so an analysis may occasionally be unavailable even if you have allowance left.</p>
        <p>Manage or cancel a paid subscription from Account. Normal cancellation keeps paid access through the end of the paid period. See the <Link href="/terms">Terms</Link> for billing and refund details.</p>
      </section>
      <section id="questions" className={styles.section}>
        <h2>Common questions</h2>
        <details><summary>Does ActionInbox automatically read my inbox or send replies?</summary><p>No. You choose the text or screenshot to analyze and send replies yourself. The optional Pro Outlook add-in reads only the email you select after you choose Send to ActionInbox; you then review it and choose Analyze email. It does not monitor your mailbox.</p></details>
        <details><summary>Why isn’t a task on Calendar?</summary><p>First accept the suggested task in Workspace. Check that its plan is active rather than archived. A task without a date appears under No due date in the task list. Also check the selected month and task filter.</p></details>
        <details><summary>What if a name, task, or date is wrong?</summary><p>Review AI output before relying on it. Use Edit requester to correct the sender, Edit date or priority to adjust a task, or remove an individual task. You can edit the reply draft before copying it. Include the email’s sender or signature when submitting it for clearer attribution.</p></details>
        <details><summary>What can I upload?</summary><p>Paste up to 12,000 characters of email text, or provide one PNG, JPEG, or WebP screenshot under 3 MB. Crop screenshots so the email is readable. Send text or one image per analysis.</p></details>
        <details><summary>What happens to my email?</summary><p>Submitted email text or screenshots go to OpenAI for analysis. ActionInbox saves the resulting plan to your account, not the original email or screenshot. Archived plans remain saved until permanently deleted. Read the <Link href="/privacy">Privacy Policy</Link> for details.</p></details>
      </section>
      <section className={styles.section}><h2>Still stuck?</h2><p>Note the page, what you tried, and the error message. A screenshot can help, but remove private information before sharing it.</p>{support && <p><a href={`mailto:${support}`}>Contact support</a></p>}<p><Link href={user ? "/overview" : "/"}>{user ? "Back to your overview" : "Back to ActionInbox"} →</Link></p></section>
    </main>
    {!user && <SiteFooter />}
  </>;
}
