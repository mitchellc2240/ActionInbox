"use client";

import { useFormStatus } from "react-dom";
import { openBilling } from "./billing-actions";

function BillingButton({ portal }: { portal: boolean }) {
  const { pending } = useFormStatus();
  return <button type="submit" name="intent" value={portal ? "portal" : "checkout"} disabled={pending}>
    {pending ? "Opening Stripe…" : portal ? "Manage subscription" : "Continue to Stripe checkout"}
  </button>;
}

export function BillingForm({ portal }: { portal: boolean }) {
  return <form action={openBilling}><BillingButton portal={portal} /></form>;
}
