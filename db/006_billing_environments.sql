CREATE TABLE IF NOT EXISTS actioninbox.billing_customers_by_mode (
  user_id text NOT NULL,
  livemode boolean NOT NULL,
  customer_id text NOT NULL,
  PRIMARY KEY (user_id, livemode),
  UNIQUE (livemode, customer_id)
);

-- Existing customers were created while checkout used Stripe test mode.
INSERT INTO actioninbox.billing_customers_by_mode (user_id, livemode, customer_id)
SELECT user_id, false, customer_id FROM actioninbox.billing_customers
ON CONFLICT (user_id, livemode) DO NOTHING;
