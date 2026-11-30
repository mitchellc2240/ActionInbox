"use server";

import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { checkoutPrice, findCustomer, getBilling, getOrCreateCustomer, siteOrigin, proPriceId } from "@/lib/billing";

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
    const { stripe, livemode } = billing;
    const tier = form.get("tier");
    if (tier !== "plus" && tier !== "pro") throw new Error("Invalid plan.");
    const price = tier === "pro" ? proPriceId() : billing.price;
    if (!price) throw new Error("Price not configured.");
    const configuredPrice = await checkoutPrice(stripe, price);
    if (configuredPrice.currency !== "usd" || configuredPrice.unit_amount !== (tier === "pro" ? 1299 : 599) || configuredPrice.recurring?.interval !== "month" || configuredPrice.recurring.interval_count !== 1) throw new Error("Unexpected plan price.");
    if (configuredPrice.livemode !== livemode) throw new Error("Stripe key and price mode must match.");
    const customer = portal
      ? await findCustomer(user.id, livemode)
      : await getOrCreateCustomer(stripe, user.id, user.email, livemode);
    if (customer) {
      const subscriptions = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
      const existingSubscription = subscriptions.data.find((sub) => !["canceled", "incomplete_expired"].includes(sub.status));
      if (portal || existingSubscription) {
        const item = existingSubscription?.items.data[0];
        const canSwitch = !portal && item && item.price.id !== price && [billing.price, proPriceId()].includes(item.price.id) && ["active", "trialing"].includes(existingSubscription!.status);
        try {
          target = (await stripe.billingPortal.sessions.create({ customer, return_url: returnUrl,
            ...(canSwitch && { flow_data: { type: "subscription_update_confirm" as const,
              subscription_update_confirm: { subscription: existingSubscription!.id, items: [{ id: item.id, price, quantity: item.quantity ?? 1 }] },
              after_completion: { type: "redirect" as const, redirect: { return_url: returnUrl } },
            } }),
          })).url;
        } catch (error) {
          if (!canSwitch) throw error;
          // Stripe may require plan switching to be enabled in the portal configuration.
          target = (await stripe.billingPortal.sessions.create({ customer, return_url: `${returnUrl}?billing=manage#subscription` })).url;
        }
      } else {
        // Reuse a checkout that is still open for this customer, so two tabs can't start two subscriptions.
        const open = await stripe.checkout.sessions.list({ customer, status: "open", limit: 10 });
        for (const session of open.data) {
          if (session.mode === "subscription" && session.client_reference_id === user.id && session.metadata?.actioninbox_price && session.metadata.actioninbox_price !== price && [billing.price, proPriceId()].includes(session.metadata.actioninbox_price)) {
            await stripe.checkout.sessions.expire(session.id);
          }
        }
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
