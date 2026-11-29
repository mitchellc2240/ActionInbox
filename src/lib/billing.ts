import Stripe from "stripe";
import { database } from "./workspace-db";
import { hasPilotAccess } from "./pilot";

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

export async function subscriptionState(stripe: Stripe, customer: string, price: string) {
  let state: "none" | "needs_attention" = "none";
  for await (const subscription of stripe.subscriptions.list({ customer, status: "all" })) {
    if (!subscription.items.data.some((item) => item.price.id === price)) continue;
    if (["active", "trialing"].includes(subscription.status)) return "active";
    if (!["canceled", "incomplete_expired"].includes(subscription.status)) state = "needs_attention";
  }
  return state;
}

export async function canUseWorkspace(userId: string) {
  if (hasPilotAccess(userId)) return true;
  const billing = getBilling();
  if (!billing) return false;
  const customer = await findCustomer(userId, billing.livemode);
  return Boolean(customer && await subscriptionState(billing.stripe, customer, billing.price) === "active");
}
