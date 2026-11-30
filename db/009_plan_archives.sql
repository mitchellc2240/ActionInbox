ALTER TABLE actioninbox.plans ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE INDEX IF NOT EXISTS plans_owner_archive_created_idx
  ON actioninbox.plans (user_id, (archived_at IS NOT NULL), created_at DESC, id DESC);
