"use server";

import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { checkoutPrice, findCustomer, getBilling, getOrCreateCustomer, siteOrigin, subscriptionState } from "@/lib/billing";

export async function openBilling(form: FormData) {
  const auth = getAuth();
  const user = auth && (await auth.getSession()).data?.user;
  const billing = getBilling();
  if (!user) redirect("/account");
  if (!billing) redirect("/account?billing=setup#subscription");
  const intent = form.get("intent");
  if (intent !== "checkout" && intent !== "portal") redirect("/account");
  const portal = form.get("intent") === "portal";
  let target: string | null = null;

  try {
    const returnUrl = `${siteOrigin()}/account`;
    const { stripe, price, livemode } = billing;
    const configuredPrice = await checkoutPrice(stripe, price);
    if (configuredPrice.livemode !== livemode) throw new Error("Stripe key and price mode must match.");
    const customer = portal
      ? await findCustomer(user.id, livemode)
      : await getOrCreateCustomer(stripe, user.id, user.email, livemode);
    if (customer) {
      const state = await subscriptionState(stripe, customer, price);
      if (portal || state !== "none") {
        target = (await stripe.billingPortal.sessions.create({ customer, return_url: returnUrl })).url;
      } else {
        // Reuse a checkout that is still open for this customer, so two tabs can't start two subscriptions.
        const open = await stripe.checkout.sessions.list({ customer, status: "open", limit: 10 });
        const existing = open.data.find((session) => session.mode === "subscription" &&
          session.client_reference_id === user.id && session.metadata?.actioninbox_price === price && session.url);
        target = existing?.url ?? (await stripe.checkout.sessions.create({
          customer,
          client_reference_id: user.id,
          mode: "subscription",
          line_items: [{ price, quantity: 1 }],
          success_url: `${returnUrl}?billing=success&session_id={CHECKOUT_SESSION_ID}#subscription`,
          cancel_url: `${returnUrl}?billing=canceled#subscription`,
          metadata: { actioninbox_user_id: user.id, actioninbox_price: price },
          subscription_data: { metadata: { actioninbox_user_id: user.id } },
        }, { idempotencyKey: `actioninbox-checkout-${customer}-${price}-${Math.floor(Date.now() / 60000)}` })).url;
      }
    }
  } catch (error) {
    console.error("ActionInbox billing session failed", error instanceof Error ? error.name : "Unknown error");
  }

  redirect(target ?? "/account?billing=unavailable#subscription");
}
