-- Production access hardening.
-- After creating the first owner account, add its auth.users id here:
-- INSERT INTO public.admin_users (user_id) VALUES ('OWNER_AUTH_USER_UUID');

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

CREATE POLICY "Admins can read their own membership"
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can insert questions"
  ON public.questions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update questions"
  ON public.questions FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
CREATE POLICY "Admins can delete questions"
  ON public.questions FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "Users can insert own sessions" ON public.practice_sessions;
DROP POLICY IF EXISTS "Users can read own sessions" ON public.practice_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON public.practice_sessions;
CREATE POLICY "Authenticated users can insert own sessions"
  ON public.practice_sessions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid()::text);
CREATE POLICY "Authenticated users can read own sessions"
  ON public.practice_sessions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid()::text);
CREATE POLICY "Authenticated users can update own sessions"
  ON public.practice_sessions FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid()::text)
  WITH CHECK (user_id = auth.uid()::text);

DROP POLICY IF EXISTS "Users can insert own answers" ON public.user_answers;
DROP POLICY IF EXISTS "Users can read own answers" ON public.user_answers;
CREATE POLICY "Authenticated users can insert answers for own sessions"
  ON public.user_answers FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.practice_sessions
      WHERE practice_sessions.id = user_answers.session_id
        AND practice_sessions.user_id = auth.uid()::text
    )
  );
CREATE POLICY "Authenticated users can read answers for own sessions"
  ON public.user_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.practice_sessions
      WHERE practice_sessions.id = user_answers.session_id
        AND practice_sessions.user_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "Anyone can upsert app config" ON public.app_config;
DROP POLICY IF EXISTS "Anyone can update app config" ON public.app_config;
CREATE POLICY "Admins can insert app config"
  ON public.app_config FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update app config"
  ON public.app_config FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Anyone can read feedback entries" ON public.feedback_entries;
DROP POLICY IF EXISTS "Anyone can insert feedback entries" ON public.feedback_entries;
DROP POLICY IF EXISTS "Anyone can update feedback entries" ON public.feedback_entries;
ALTER TABLE public.feedback_entries
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE POLICY "Authenticated users can submit feedback"
  ON public.feedback_entries FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins can read feedback entries"
  ON public.feedback_entries FOR SELECT
  TO authenticated
  USING (public.is_admin() OR user_id = auth.uid());
CREATE POLICY "Admins can update feedback entries"
  ON public.feedback_entries FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Anyone can read user presence" ON public.user_presence;
DROP POLICY IF EXISTS "Anyone can insert user presence" ON public.user_presence;
DROP POLICY IF EXISTS "Anyone can update user presence" ON public.user_presence;
CREATE POLICY "Admins can read user presence"
  ON public.user_presence FOR SELECT
  TO authenticated
  USING (public.is_admin());
CREATE POLICY "Authenticated users can insert own presence"
  ON public.user_presence FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid()::text);
CREATE POLICY "Authenticated users can update own presence"
  ON public.user_presence FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid()::text)
  WITH CHECK (user_id = auth.uid()::text);

DELETE FROM public.app_config WHERE key = 'admin_passcode';
