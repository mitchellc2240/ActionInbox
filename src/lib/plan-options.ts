export const planOptions = {
  free: { name: "Free", price: 0, limit: 20, description: "Try it on the emails that matter." },
  plus: { name: "Plus", price: 5.99, limit: 200, description: "For regular email and project planning." },
  pro: { name: "Pro", price: 12.99, limit: 500, description: "More room for a busy workload." },
} as const;
export type PlanTier = keyof typeof planOptions;

export function usagePeriod(now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const month = `${day.slice(0, 7)}-01`;
  const reset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
  return { day, month, reset };
}

export function tierForPrices(prices: string[], plus?: string, pro?: string): PlanTier | null {
  if (pro && pro !== plus && prices.includes(pro)) return "pro";
  if (plus && prices.includes(plus)) return "plus";
  return null;
}
