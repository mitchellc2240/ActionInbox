import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, contactLine } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What ActionInbox collects, how emails are analyzed, and how to delete your data.",
};

export default function Privacy() {
  return <LegalPage title="Privacy Policy" updated="November 30, 2026">
    <p>ActionInbox turns an email you paste or upload into a summary, tasks and a draft reply. This page explains what that involves for your data, in plain language.</p>

    <h2>What we collect</h2>
    <ul>
      <li><strong>Account details:</strong> your name, email address and password, handled by our authentication provider (Neon Auth). We never see your password.</li>
      <li><strong>Saved plans:</strong> the summary, tasks, deadlines, priorities, completion state and draft reply generated for each email you analyze.</li>
      <li><strong>Preferences:</strong> your summary length, task scope, reply tone and optional sign-off.</li>
      <li><strong>Usage counts:</strong> how many analyses you run each month, to enforce your plan allowance and service capacity limits.</li>
      <li><strong>Billing:</strong> if you subscribe, a link between your account and your Stripe customer record, plus subscription status. Card details go directly to Stripe and never reach ActionInbox.</li>
    </ul>

    <h2>What happens to the emails you submit</h2>
    <p>Your saved AI preferences may include your role, name aliases, writing instructions, priority rules, and date settings. These are specific to your account and are sent with new analysis requests to personalize results.</p>
    <p>For the optional Outlook add-in, only the selected email is read after you choose Send to ActionInbox. Its text stays in the add-in until you submit it for analysis. The add-in does not automatically monitor your mailbox. Archived plans remain stored in your account until permanently deleted.</p>
    <p>The text or screenshot you submit is sent to OpenAI to generate the analysis. ActionInbox asks OpenAI not to store the request, and does not save the original email text or screenshot itself. Only the generated plan is saved to your account. OpenAI may retain API data for a limited time for abuse monitoring under its own API policies.</p>
    <p>Please remove passwords, financial details and other sensitive information you don&apos;t need analyzed before submitting.</p>

    <h2>Who processes your data</h2>
    <ul>
      <li>Vercel hosts the website.</li>
      <li>Neon stores your account and saved plans.</li>
      <li>OpenAI analyzes the emails you submit.</li>
      <li>Stripe processes subscription payments.</li>
    </ul>
    <p>We don&apos;t sell your data or use it for advertising.</p>

    <h2>Cookies</h2>
    <p>We use cookies only to keep you signed in and to remember your time zone for due dates. There are no advertising or analytics cookies.</p>

    <h2>Your choices</h2>
    <ul>
      <li>Delete any saved plan or task from your <Link href="/workspace">Workspace</Link> at any time. Deletion is permanent.</li>
      <li>Cancel a subscription from your <Link href="/account">Account</Link> page through Stripe.</li>
      <li>To delete your account or ask what we hold about you, {contactLine()}.</li>
    </ul>

    <h2>Changes</h2>
    <p>If this policy changes, we&apos;ll update the date above. Material changes will be announced in the app.</p>
  </LegalPage>;
}
