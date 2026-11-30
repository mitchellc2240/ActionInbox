import Stripe from "stripe";
import { unstable_cache } from "next/cache";
import { database } from "./workspace-db";

export class BillingConfigurationError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

export function billingFailure(error: unknown, step: string) {
  if (error instanceof BillingConfigurationError) return error.code;
  if (error instanceof Stripe.errors.StripeAuthenticationError) return "stripe-key-invalid";
  if (error instanceof Stripe.errors.StripePermissionError) return `${step}-permission-denied`;
  if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === "resource_missing") {
    return `${step}-not-found`;
  }
  return `${step}-unavailable`;
}

export function getBilling() {
  const key = process.env.STRIPE_SECRET_KEY;
  const price = process.env.STRIPE_PRICE_ID;
  if (!key || !price) return null;
  const livemode = /^(?:sk|rk)_live_/.test(key);
  if (!livemode && !/^(?:sk|rk)_test_/.test(key)) return null;
  return { stripe: new Stripe(key, { timeout: 10000, maxNetworkRetries: 1 }), price, livemode };
}

export async function checkoutPrice(stripe: Stripe, priceId: string) {
  const price = await stripe.prices.retrieve(priceId, { expand: ["product"] });
  if (!price.active || !price.recurring || price.type !== "recurring" || price.unit_amount === null) {
    throw new BillingConfigurationError("price-must-be-active-and-recurring");
  }
  const product = price.product;
  if (typeof product !== "string" && ("deleted" in product || !product.active)) {
    throw new BillingConfigurationError("product-must-be-active");
  }
  return price;
}

export function formatPrice(price: Stripe.Price) {
  const zeroDecimal = ["bif", "clp", "djf", "gnf", "jpy", "kmf", "krw", "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf"];
  const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: price.currency })
    .format((price.unit_amount ?? 0) / (zeroDecimal.includes(price.currency) ? 1 : 100));
  const recurring = price.recurring;
  const interval = !recurring ? "" : recurring.interval_count === 1 ? recurring.interval : `${recurring.interval_count} ${recurring.interval}s`;
  return { amount, interval };
}

/** Price shown on the public homepage, cached for an hour. Returns null when billing isn't configured or Stripe fails. */
export const publicPrice = unstable_cache(async () => {
  const billing = getBilling();
  if (!billing) return null;
  try {
    return formatPrice(await checkoutPrice(billing.stripe, billing.price));
  } catch {
    return null;
  }
}, ["actioninbox-public-price"], { revalidate: 3600 });

export function siteOrigin() {
  const configured = process.env.ACTIONINBOX_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  const origin = new URL(configured);
  if (origin.protocol !== "https:" && origin.hostname !== "localhost") throw new Error("Invalid site origin.");
  return origin.origin;
}

export async function findCustomer(userId: string, livemode: boolean) {
  const [row] = await database()`
    SELECT customer_id FROM actioninbox.billing_customers_by_mode
    WHERE user_id = ${userId} AND livemode = ${livemode}
  `;
  return row?.customer_id as string | undefined;
}

export async function getOrCreateCustomer(stripe: Stripe, userId: string, email: string, livemode: boolean) {
  const existing = await findCustomer(userId, livemode);
  if (existing) return existing;

  const customer = await stripe.customers.create(
    { email, metadata: { actioninbox_user_id: userId } },
    { idempotencyKey: `actioninbox-customer-${livemode ? "live" : "test"}-${userId}` },
  );
  const [row] = await database()`
    INSERT INTO actioninbox.billing_customers_by_mode (user_id, livemode, customer_id)
    VALUES (${userId}, ${livemode}, ${customer.id})
    ON CONFLICT (user_id, livemode) DO UPDATE SET user_id = EXCLUDED.user_id
    RETURNING customer_id
  `;
  return row.customer_id as string;
}

export async function subscriptionState(stripe: Stripe, customer: string, price: string): Promise<SubscriptionState> {
  let state: SubscriptionState = "none";
  for await (const subscription of stripe.subscriptions.list({ customer, status: "all" })) {
    if (!subscription.items.data.some((item) => item.price.id === price)) continue;
    if (["active", "trialing"].includes(subscription.status)) return "active";
    if (!["canceled", "incomplete_expired"].includes(subscription.status)) state = "needs_attention";
  }
  return state;
}

export type SubscriptionState = "active" | "needs_attention" | "none";

/** Stores the latest subscription status sent by Stripe webhooks. Older events never overwrite newer ones. */
export async function recordSubscription(subscription: Stripe.Subscription, eventCreated: number) {
  const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
  const prices = subscription.items.data.map((item) => item.price.id);
  await database()`
    INSERT INTO actioninbox.billing_subscriptions
      (subscription_id, customer_id, livemode, status, price_ids, cancel_at_period_end, event_created)
    VALUES (${subscription.id}, ${customer}, ${subscription.livemode}, ${subscription.status},
      ${prices}::text[], ${subscription.cancel_at_period_end}, to_timestamp(${eventCreated}))
    ON CONFLICT (subscription_id) DO UPDATE SET
      status = EXCLUDED.status,
      price_ids = EXCLUDED.price_ids,
      cancel_at_period_end = EXCLUDED.cancel_at_period_end,
      event_created = EXCLUDED.event_created,
      updated_at = now()
    WHERE actioninbox.billing_subscriptions.event_created <= EXCLUDED.event_created
  `;
}

/** Last status recorded by webhooks, used when Stripe can't be reached. */
export async function storedSubscriptionState(customer: string, price: string): Promise<SubscriptionState | null> {
  const rows = await database()`
    SELECT status FROM actioninbox.billing_subscriptions
    WHERE customer_id = ${customer} AND ${price} = ANY(price_ids)
  ` as { status: string }[];
  if (!rows.length) return null;
  if (rows.some((row) => ["active", "trialing"].includes(row.status))) return "active";
  if (rows.some((row) => !["canceled", "incomplete_expired"].includes(row.status))) return "needs_attention";
  return "none";
}

/** Public Stripe price IDs; keys remain server-only. */
export function proPriceId() {
  return process.env.STRIPE_PRO_PRICE_ID || (getBilling()?.livemode ? "price_1UhcFiAPIm553ka1F9jfd0yv" : undefined);
}
