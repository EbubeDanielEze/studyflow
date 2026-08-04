/*
  # Create App Config Table

  Stores admin-managed app settings that should sync across all devices.
  The client keeps a local cached copy for offline use and syncs this table
  whenever connectivity is available.
*/

CREATE TABLE IF NOT EXISTS app_config (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read app config"
  ON app_config FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can upsert app config"
  ON app_config FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update app config"
  ON app_config FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
