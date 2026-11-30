ALTER TABLE actioninbox.plans ADD COLUMN IF NOT EXISTS completed_at jsonb NOT NULL DEFAULT '{}'::jsonb;
