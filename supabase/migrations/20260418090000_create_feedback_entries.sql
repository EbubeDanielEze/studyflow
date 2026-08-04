/*
  # Create Feedback Entries Table

  Stores user-submitted feedback so it can sync across devices and show in the
  admin console even when feedback is submitted from a different browser/profile.
*/

CREATE TABLE IF NOT EXISTS feedback_entries (
  id text PRIMARY KEY,
  message text NOT NULL,
  category text NOT NULL,
  rating integer NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE feedback_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read feedback entries"
  ON feedback_entries FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert feedback entries"
  ON feedback_entries FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update feedback entries"
  ON feedback_entries FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
