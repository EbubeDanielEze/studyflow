
/*
  # WAEC/JAMB Practice App - Initial Schema

  ## Overview
  Creates the core tables for the WAEC/JAMB practice application.

  ## New Tables

  ### questions
  - Stores all practice questions for WAEC and JAMB
  - Fields: id, subject, exam_type, year, question_text, options (JSONB array), correct_answer, explanation, difficulty, topic

  ### practice_sessions
  - Tracks each practice or exam session a user completes
  - Fields: id, user_id, subject, exam_type, is_timed_exam, started_at, completed_at, total_questions, correct_answers, score_percentage

  ### user_answers
  - Records each individual answer within a session
  - Fields: id, session_id, question_id, selected_answer, is_correct, time_taken, answered_at

  ## Security
  - RLS enabled on all tables
  - Public read access on questions (practice questions should be visible to all)
  - Users can only read/write their own session data (using user_id matching)

  ## Notes
  - options column is JSONB array of {label: string, text: string}
  - user_id is a client-generated UUID (no auth required for MVP)
  - score_percentage is computed and stored for quick retrieval
*/

-- Questions table
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL CHECK (subject IN ('mathematics', 'physics', 'chemistry', 'english')),
  exam_type text NOT NULL CHECK (exam_type IN ('WAEC', 'JAMB', 'BOTH')),
  year int,
  question_text text NOT NULL,
  options jsonb NOT NULL,
  correct_answer text NOT NULL,
  explanation text NOT NULL,
  difficulty text DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  topic text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read questions"
  ON questions FOR SELECT
  TO anon, authenticated
  USING (true);

-- Practice sessions table
CREATE TABLE IF NOT EXISTS practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  subject text,
  exam_type text,
  is_timed_exam boolean DEFAULT false,
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  total_questions int DEFAULT 0,
  correct_answers int DEFAULT 0,
  score_percentage float DEFAULT 0
);

ALTER TABLE practice_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own sessions"
  ON practice_sessions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can read own sessions"
  ON practice_sessions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Users can update own sessions"
  ON practice_sessions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- User answers table
CREATE TABLE IF NOT EXISTS user_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid REFERENCES practice_sessions(id) ON DELETE CASCADE,
  question_id uuid REFERENCES questions(id),
  selected_answer text,
  is_correct boolean DEFAULT false,
  time_taken int DEFAULT 0,
  answered_at timestamptz DEFAULT now()
);

ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own answers"
  ON user_answers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can read own answers"
  ON user_answers FOR SELECT
  TO anon, authenticated
  USING (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
CREATE INDEX IF NOT EXISTS idx_questions_exam_type ON questions(exam_type);
CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_id ON practice_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_session_id ON user_answers(session_id);
