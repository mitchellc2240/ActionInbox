"use client";

import { useFormStatus } from "react-dom";
import { openBilling } from "./billing-actions";

function BillingButton({ portal, label }: { portal: boolean; label?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" name="intent" value={portal ? "portal" : "checkout"} disabled={pending}>
    {pending ? "Opening Stripe…" : label ?? (portal ? "Manage billing" : "Choose Plus")}
  </button>;
}

export function BillingForm({ portal, tier = "plus", label }: { portal: boolean; tier?: "plus" | "pro"; label?: string }) {
  return <form action={openBilling}><input type="hidden" name="tier" value={tier} /><BillingButton portal={portal} label={label} /></form>;
}
