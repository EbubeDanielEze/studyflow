/*
  # Create User Presence Table

  Tracks lightweight app usage metadata for admin analytics.
  This is intentionally simple and offline-friendly: clients upsert a row
  whenever they successfully reconnect and sync.
*/

CREATE TABLE IF NOT EXISTS user_presence (
  user_id text PRIMARY KEY,
  email text,
  display_name text,
  last_seen_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  last_sync_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  total_completed_sessions integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE user_presence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read user presence"
  ON user_presence FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert user presence"
  ON user_presence FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update user presence"
  ON user_presence FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
