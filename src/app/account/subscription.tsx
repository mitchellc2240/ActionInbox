import Link from "next/link";
import {
  BillingConfigurationError, billingFailure, checkoutPrice, findCustomer, formatPrice, getBilling,
  storedSubscriptionState, subscriptionState, type SubscriptionState,
} from "@/lib/billing";
import { BillingForm } from "./billing-form";
import styles from "./account.module.css";

const statusLabels: Record<SubscriptionState, string> = {
  active: "Active subscription",
  needs_attention: "Payment needs attention",
  none: "Free beta",
};

function Heading({ state }: { state?: SubscriptionState }) {
  return <div className={styles.cardHeader}>
    <h2 id="subscription-heading">Subscription</h2>
    {state && <span className={styles.badge} data-state={state}>{statusLabels[state]}</span>}
  </div>;
}

function PolicyLinks({ interval }: { interval: string }) {
  return <p className={styles.terms}>
    Renews every {interval} until canceled. Cancel anytime in Stripe. See the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
  </p>;
}

export async function Subscription({ userId, status, sessionId }: {
  userId: string; status?: string; sessionId?: string;
}) {
  const billing = getBilling();
  if (!billing) {
    return <section id="subscription" aria-labelledby="subscription-heading">
      <Heading />
      <p role="status">ActionInbox is free during the beta. Paid plans aren&apos;t available yet.</p>
    </section>;
  }

  let step = "price";
  let customer: string | undefined;
  try {
    const { stripe, price, livemode } = billing;
    const configuredPrice = await checkoutPrice(stripe, price);
    if (configuredPrice.livemode !== livemode) throw new BillingConfigurationError("stripe-key-price-mode-mismatch");
    step = "customer-record";
    customer = await findCustomer(userId, livemode);
    step = "subscription";
    const state: SubscriptionState = customer ? await subscriptionState(stripe, customer, price) : "none";

    let paid = false;
    if (status === "success" && customer && sessionId?.startsWith("cs_")) {
      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        paid = session.customer === customer && session.client_reference_id === userId &&
          session.status === "complete" && session.payment_status === "paid";
      } catch (error) {
        console.error("ActionInbox payment confirmation unavailable", { reference: billingFailure(error, "payment-confirmation") });
      }
    }

    const { amount, interval } = formatPrice(configuredPrice);

    return <section id="subscription" aria-labelledby="subscription-heading">
      <Heading state={state} />
      <p className={styles.price}><strong>{amount}</strong><span> / {interval}</span></p>
      {state === "active"
        ? <p className={styles.description}>Thank you for supporting ActionInbox. Manage your plan, payment method and invoices in Stripe.</p>
        : state === "needs_attention"
          ? <p className={styles.description}>Stripe couldn&apos;t complete your last payment. Update your payment method to keep your subscription.</p>
          : <p className={styles.description}>Everything in ActionInbox is free while it&apos;s in beta. A subscription is optional and supports its development.</p>}
      {!configuredPrice.livemode && <p className={styles.notice}>Stripe test mode. Use card 4242 4242 4242 4242, any future expiry and any CVC. No money moves.</p>}
      {paid && <p role="status" className={styles.success}>Payment confirmed. Thank you! <Link href="/workspace">Open your workspace</Link></p>}
      {status === "success" && !paid && state !== "active" && <p role="status">Checking your payment. Refresh this page in a moment to confirm.</p>}
      {status === "canceled" && <p role="status">Checkout canceled. Nothing was charged.</p>}
      {status === "unavailable" && <p role="alert">Couldn&apos;t open Stripe. Please try again shortly.</p>}
      <BillingForm portal={state !== "none"} />
      <PolicyLinks interval={interval} />
    </section>;
  } catch (error) {
    const reference = billingFailure(error, step);
    console.error("ActionInbox subscription unavailable", { reference });
    const stored = customer && billing ? await storedSubscriptionState(customer, billing.price).catch(() => null) : null;
    return <section id="subscription" aria-labelledby="subscription-heading">
      <Heading state={stored ?? undefined} />
      <p role="alert">Billing details are temporarily unavailable. Your workspace isn&apos;t affected. Please try again shortly.</p>
      <p className={styles.reference}>Support reference · {reference}</p>
    </section>;
  }
}
