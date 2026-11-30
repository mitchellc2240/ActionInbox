ALTER TABLE actioninbox.analysis_preferences ADD COLUMN IF NOT EXISTS extra jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS actioninbox.monthly_analysis_usage (
  user_id text NOT NULL,
  usage_month date NOT NULL,
  attempts integer NOT NULL CHECK (attempts >= 0),
  PRIMARY KEY (user_id, usage_month)
);
CREATE TABLE IF NOT EXISTS actioninbox.analysis_global_usage (
  usage_day date PRIMARY KEY,
  attempts integer NOT NULL CHECK (attempts >= 0)
);
CREATE TABLE IF NOT EXISTS actioninbox.analysis_reservations (
  id uuid PRIMARY KEY,
  user_id text NOT NULL,
  usage_month date NOT NULL,
  usage_day date NOT NULL
);

-- Preserve usage already incurred before the monthly plans were introduced.
INSERT INTO actioninbox.monthly_analysis_usage (user_id, usage_month, attempts)
SELECT user_id, date_trunc('month', usage_day)::date, sum(attempts)::integer
FROM actioninbox.analysis_usage GROUP BY user_id, date_trunc('month', usage_day)::date
ON CONFLICT (user_id, usage_month) DO NOTHING;
INSERT INTO actioninbox.analysis_global_usage (usage_day, attempts)
SELECT usage_day, attempts FROM actioninbox.beta_usage
ON CONFLICT (usage_day) DO NOTHING;
