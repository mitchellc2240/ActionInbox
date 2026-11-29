import Link from "next/link";
import { BillingConfigurationError, billingFailure, checkoutPrice, findCustomer, getBilling, subscriptionState } from "@/lib/billing";
import { BillingForm } from "./billing-form";

export async function Subscription({ userId, status, sessionId }: {
  userId: string; status?: string; sessionId?: string;
}) {
  const billing = getBilling();
  if (!billing) {
    return <section id="subscription">
      <h2>ActionInbox subscription</h2>
      <p role="status">Checkout setup is in progress. Please check back shortly.</p>
    </section>;
  }

  let step = "price";
  try {
    const { stripe, price, livemode } = billing;
    const configuredPrice = await checkoutPrice(stripe, price);
    if (configuredPrice.livemode !== livemode) throw new BillingConfigurationError("stripe-key-price-mode-mismatch");
    step = "customer-record";
    const customer = await findCustomer(userId, livemode);
    step = "subscription";
    const state = customer ? await subscriptionState(stripe, customer, price) : "none";
    let paid = false;
    if (status === "success" && customer && sessionId?.startsWith("cs_")) {
      step = "payment-confirmation";
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      paid = session.customer === customer && session.client_reference_id === userId &&
        session.status === "complete" && session.payment_status === "paid";
    }
    const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: configuredPrice.currency })
      .format(configuredPrice.unit_amount! / (["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"].includes(configuredPrice.currency) ? 1 : 100));
    const recurring = configuredPrice.recurring!;
    const interval = recurring.interval_count === 1 ? recurring.interval : `${recurring.interval_count} ${recurring.interval}s`;
    return <section id="subscription">
      <h2>ActionInbox subscription</h2>
      <p>Turn emails into summaries, tasks, deadlines, and editable reply drafts. Keep your plans organized in your own workspace and Calendar.</p>
      <p><strong>{amount} per {interval}</strong></p>
      {configuredPrice.livemode && <p>Payment starts a recurring subscription at the price above. Manage or cancel it through Manage subscription after checkout.</p>}
      {!configuredPrice.livemode && <p>Stripe test checkout. Use the test card 4242 4242 4242 4242, a future expiry date, and any three-digit CVC. Test payments move no money.</p>}
      {paid && <p role="status">Payment confirmed. Thank you! <Link href="/workspace">Open your workspace</Link></p>}
      {status === "success" && !paid && <p role="status">Checking payment status. Refresh this page shortly to confirm.</p>}
      {status === "canceled" && <p role="status">Checkout canceled. You can try again whenever you are ready.</p>}
      {status === "unavailable" && <p role="alert">Could not open Stripe. Please try again shortly.</p>}
      {state === "active" && <p>Your subscription is active.</p>}
      {state === "needs_attention" && <p>Your subscription needs attention. Open Stripe to review it.</p>}
      <BillingForm portal={state !== "none"} />
    </section>;
  } catch (error) {
    const reference = billingFailure(error, step);
    console.error("ActionInbox subscription unavailable", { reference });
    return <section id="subscription">
      <h2>ActionInbox subscription</h2>
      <p role="alert">Checkout is temporarily unavailable. Please try again shortly or contact support.</p>
      <p>Support reference · {reference}</p>
    </section>;
  }
}
