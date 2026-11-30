import { getBilling, findCustomer, proPriceId } from "./billing";
import { tierForPrices, type PlanTier } from "./plan-options";

export async function accountPlan(userId: string) {
  const billing = getBilling();
  const empty = { tier: "free" as PlanTier, state: "none", renewal: null as number | null, canceling: false, card: null as string | null };
  if (!billing) return empty;
  const customer = await findCustomer(userId, billing.livemode);
  if (!customer) return empty;
  let attention = false;
  let best: typeof empty | null = null;
  for await (const sub of billing.stripe.subscriptions.list({ customer, status: "all", expand: ["data.default_payment_method"] })) {
    const tier = tierForPrices(sub.items.data.map((item) => item.price.id), billing.price, proPriceId());
    if (!tier) continue;
    if (!["active", "trialing"].includes(sub.status)) {
      if (!["canceled", "incomplete_expired"].includes(sub.status)) attention = true;
      continue;
    }
    const method = sub.default_payment_method;
    const card = method && typeof method !== "string" && method.type === "card" && method.card
      ? `${method.card.brand} •••• ${method.card.last4}` : null;
    const item = sub.items.data[0];
    const current = { tier, state: sub.status, renewal: item?.current_period_end ?? null, canceling: sub.cancel_at_period_end, card };
    if (!best || tier === "pro") best = current;
  }
  return best ?? { ...empty, state: attention ? "needs_attention" : "none" };
}
