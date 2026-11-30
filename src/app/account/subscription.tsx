import { cache } from "react";
import Link from "next/link";
import { accountPlan } from "@/lib/account-plan";
import { monthlyUsage } from "@/lib/analysis-usage";
import { checkoutPrice, findCustomer, getBilling, proPriceId } from "@/lib/billing";
import { planOptions } from "@/lib/plan-options";
import { BillingForm } from "./billing-form";
import styles from "./account.module.css";

const loadSubscription = cache(async (userId: string) => {
  const billing = getBilling();
  const [current, usage] = await Promise.all([accountPlan(userId).catch(() => null), monthlyUsage(userId).catch(() => null)]);
  const pro = proPriceId();
  const availability = await Promise.all(([billing?.price, pro] as const).map(async (id, index) => {
    if (!billing || !id) return false;
    try {
      const price = await checkoutPrice(billing.stripe, id);
      return price.livemode === billing.livemode && price.currency === "usd" && price.unit_amount === (index === 0 ? 599 : 1299) && price.recurring?.interval === "month" && price.recurring.interval_count === 1;
    } catch { return false; }
  }));
  return { billing, current, usage, availability };
});

export async function Subscription({ userId, status, sessionId, view = "current" }: { userId: string; status?: string; sessionId?: string; view?: "current" | "comparison" }) {
  const { billing, current, usage, availability } = await loadSubscription(userId);
  let paid = false;
  if (view === "current" && status === "success" && sessionId?.startsWith("cs_") && billing) {
    try {
      const customer = await findCustomer(userId, billing.livemode);
      const checkout = await billing.stripe.checkout.sessions.retrieve(sessionId);
      paid = checkout.customer === customer && checkout.client_reference_id === userId && checkout.status === "complete" && checkout.payment_status === "paid";
    } catch { /* The current subscription remains the source of access. */ }
  }
  return <section id={view === "current" ? "subscription" : "compare-plans"} aria-labelledby={view === "current" ? "subscription-heading" : "compare-heading"}>
    {view === "current" ? <>
    <div className={styles.cardHeader}>
      <h2 id="subscription-heading">Your current plan</h2>
      {current && <span className={styles.badge} data-state={current.tier === "free" ? "none" : "active"}>{planOptions[current.tier].name}</span>}
    </div>
    {!current ? <p role="alert">Could not verify your current plan. Refresh before making billing changes.</p> : <>
      <p className={styles.description}>{current.tier === "free" ? "Your free workspace includes summaries, tasks, Calendar, and editable replies." : `${planOptions[current.tier].name} is active. Your current subscription price stays unchanged.`}</p>
      {usage ? <div className={styles.usage}>
        <strong>{usage.used} of {planOptions[current.tier].limit} analyses used this month</strong>
        <progress value={Math.min(usage.used, planOptions[current.tier].limit)} max={planOptions[current.tier].limit} aria-label="Monthly analysis usage" />
        <span>Resets {new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${usage.reset}T00:00:00Z`))} at midnight UTC. Allowances follow calendar months.</span>
      </div> : <p role="alert">Usage is temporarily unavailable.</p>}
      {current.renewal && <p className={styles.description}>{current.canceling ? "Paid access ends" : "Next renewal"}: {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(current.renewal * 1000))}</p>}
      {current.card && <p className={styles.description}>Payment method: {current.card}</p>}
      {current.state === "needs_attention" && <p role="alert">Your payment needs attention. Update it in Manage billing.</p>}
      {(current.tier !== "free" || current.state === "needs_attention") && <BillingForm portal />}
    </>}
    <p className={styles.description}><Link href="/outlook/setup">Set up the Outlook add-in</Link> · Included with Pro. Send selected emails to ActionInbox.</p>
    {billing && !billing.livemode && <p className={styles.notice}>Stripe test mode. No real payments.</p>}
    {paid && <p role="status" className={styles.success}>Payment confirmed. Your plan is ready.</p>}
    {status === "success" && !paid && current?.tier === "free" && <p role="status">Checking payment. Refresh shortly to confirm your plan.</p>}
    {status === "canceled" && <p role="status">Checkout canceled. Nothing was charged.</p>}
    {status === "unavailable" && <p role="alert">Could not open billing. Please try again shortly.</p>}
    {status === "manage" && <p role="status">Manage your plan in Stripe. If switching plans is unavailable there, contact support.</p>}
    </> : <>
    <h2 id="compare-heading">Compare plans</h2>
    <div className={styles.planGrid}>
      {Object.entries(planOptions).map(([key, plan]) => {
        const tier = key as keyof typeof planOptions;
        const selected = current?.tier === tier;
        return <article key={tier} className={styles.planCard} data-current={selected || undefined}>
          <div className={styles.cardHeader}><h3>{plan.name}</h3>{selected && <span className={styles.badge}>Current plan</span>}</div>
          <p className={styles.planPrice}><strong>${plan.price.toFixed(2)}</strong><span> / month</span></p>
          <p>{plan.description}</p>
          <ul><li><strong>{plan.limit} analyses / month</strong></li><li>Text and screenshots</li><li>Saved plans and Calendar</li><li>Editable replies and AI preferences</li>{tier === "pro" && <li>Outlook selected-email add-in</li>}</ul>
          {tier === "free" ? current && !selected && <BillingForm portal label="Manage or cancel" />
            : selected ? <p className={styles.hint}>You’re on this plan.</p>
            : current && availability[tier === "plus" ? 0 : 1] ? <BillingForm portal={false} tier={tier} label={current.tier === "free" ? `Choose ${plan.name}` : `Switch to ${plan.name}`} />
            : <p className={styles.hint}>Checkout temporarily unavailable.</p>}
        </article>;
      })}
    </div>
    <p className={styles.terms}>Paid plans renew monthly until canceled. Cancel in Manage billing. Existing $5.99 supporters receive Plus at their current price. Upgrades are confirmed in Stripe before payment. See <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy</Link>.</p>
    </>}
  </section>;
}
