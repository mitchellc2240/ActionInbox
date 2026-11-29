import type Stripe from "stripe";
import { getBilling, recordSubscription } from "@/lib/billing";

const subscriptionEvents = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
]);

export async function POST(request: Request) {
  const billing = getBilling();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!billing || !secret) return Response.json({ error: "Webhook is not configured." }, { status: 503 });

  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature." }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = billing.stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }
  if (event.livemode !== billing.livemode) return Response.json({ received: true, ignored: "mode" });

  try {
    if (subscriptionEvents.has(event.type)) {
      await recordSubscription(event.data.object as Stripe.Subscription, event.created);
    } else if (event.type === "checkout.session.completed" || event.type === "invoice.payment_failed") {
      const object = event.data.object as { subscription?: string | { id: string } | null; parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null };
      const reference = object.subscription ?? object.parent?.subscription_details?.subscription;
      const id = typeof reference === "string" ? reference : reference?.id;
      if (id) await recordSubscription(await billing.stripe.subscriptions.retrieve(id), event.created);
    }
  } catch (error) {
    console.error("ActionInbox webhook failed", event.type, error instanceof Error ? error.name : "Unknown error");
    return Response.json({ error: "Could not record the event." }, { status: 500 });
  }
  return Response.json({ received: true });
}
