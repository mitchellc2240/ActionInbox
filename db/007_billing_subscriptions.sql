-- Subscription status recorded from Stripe webhooks (see src/app/api/stripe/webhook/route.ts).
CREATE TABLE IF NOT EXISTS actioninbox.billing_subscriptions (
  subscription_id text PRIMARY KEY,
  customer_id text NOT NULL,
  livemode boolean NOT NULL,
  status text NOT NULL,
  price_ids text[] NOT NULL DEFAULT '{}',
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  event_created timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_subscriptions_customer
  ON actioninbox.billing_subscriptions (customer_id);
