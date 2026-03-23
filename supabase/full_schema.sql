-- ============================================================================
-- FINAL PROPER SCHEMA SETUP
-- ============================================================================
-- Run this in the Supabase SQL Editor.
-- This script RECREATES the public schema tables but DOES NOT delete auth users.
-- ============================================================================

-- 1. Drop Tables (Reverse Order of Dependencies)
DROP TABLE IF EXISTS job_status CASCADE;
DROP TABLE IF EXISTS discussions CASCADE;
DROP TABLE IF EXISTS contest_submissions CASCADE;
DROP TABLE IF EXISTS contest_participants CASCADE;
DROP TABLE IF EXISTS contest_problems CASCADE;
DROP TABLE IF EXISTS contests CASCADE;
DROP TABLE IF EXISTS submissions CASCADE;
DROP TABLE IF EXISTS problems CASCADE;

-- 2. Create Problems Table
CREATE TABLE IF NOT EXISTS problems (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  test_cases JSONB NOT NULL, -- [{ "input": "1 2", "expected": "3" }]
  time_limit NUMERIC DEFAULT 1.0,
  memory_limit INT DEFAULT 128000,
  is_public BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2.5 Create Job Status Table
-- NOTE: The frontend no longer polls this table. The /execute endpoint now returns
-- results synchronously. This table is kept for backward compatibility — the backend
-- still writes to it so any legacy consumers continue to work.
CREATE TABLE IF NOT EXISTS job_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data JSONB NOT NULL, -- Stores status, results, and error messages
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Create Submissions Table
CREATE TABLE IF NOT EXISTS submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  status TEXT DEFAULT 'Pending' NOT NULL,
  all_passed BOOLEAN DEFAULT false,
  results JSONB,
  execution_time NUMERIC,
  memory_usage NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Contests Table
CREATE TABLE IF NOT EXISTS contests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create Contest Problems Table
CREATE TABLE IF NOT EXISTS contest_problems (
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
  points INT DEFAULT 100,
  "order" INT DEFAULT 0,
  PRIMARY KEY (contest_id, problem_id)
);

-- 6. Create Contest Participants Table
CREATE TABLE IF NOT EXISTS contest_participants (
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  score INT DEFAULT 0,
  last_submission_time TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (contest_id, user_id)
);

-- 7. Create Contest Submissions Table
CREATE TABLE IF NOT EXISTS contest_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id TEXT UNIQUE,
  code TEXT,
  language TEXT NOT NULL,
  status TEXT DEFAULT 'Pending' NOT NULL,
  test_cases_passed INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Create Discussions Table
CREATE TABLE IF NOT EXISTS discussions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  parent_id UUID REFERENCES discussions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_problems_visibility ON problems(is_public);
CREATE INDEX IF NOT EXISTS idx_problems_slug ON problems(slug);
CREATE INDEX IF NOT EXISTS idx_submissions_user_problem ON submissions(user_id, problem_id);
CREATE INDEX IF NOT EXISTS idx_contest_submissions_contest_user ON contest_submissions(contest_id, user_id);
CREATE INDEX IF NOT EXISTS idx_contest_participants_leaderboard ON contest_participants(contest_id, score DESC, last_submission_time ASC);
CREATE INDEX IF NOT EXISTS idx_discussions_problem ON discussions(problem_id);
CREATE INDEX IF NOT EXISTS idx_discussions_parent ON discussions(parent_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES & REALTIME
-- ============================================================================
-- Enable Realtime for the job_status and submissions tables
ALTER PUBLICATION supabase_realtime ADD TABLE job_status;
ALTER PUBLICATION supabase_realtime ADD TABLE submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE contest_submissions;

ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contests ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE discussions ENABLE ROW LEVEL SECURITY;

-- PROBLEMS
CREATE POLICY "Public Read Problems" ON problems FOR SELECT USING (true);
CREATE POLICY "Admin Manage Problems" ON problems FOR ALL USING (
  (auth.jwt() ->> 'email') = 'admin@du.ac.in'
);

-- JOB STATUS
ALTER TABLE job_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own job status" ON job_status FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- SUBMISSIONS
CREATE POLICY "Users view own submissions" ON submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own submissions" ON submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- CONTESTS
CREATE POLICY "Public Read Contests" ON contests FOR SELECT USING (true);
CREATE POLICY "Admin Manage Contests" ON contests FOR ALL USING (
  (auth.jwt() ->> 'email') = 'admin@du.ac.in'
);

-- CONTEST PROBLEMS
CREATE POLICY "Public Read Contest Problems" ON contest_problems FOR SELECT USING (true);
CREATE POLICY "Admin Manage Contest Problems" ON contest_problems FOR ALL USING (
  (auth.jwt() ->> 'email') = 'admin@du.ac.in'
);

-- CONTEST PARTICIPANTS
CREATE POLICY "Public Read Participants" ON contest_participants FOR SELECT USING (true);
CREATE POLICY "Users Join Contest" ON contest_participants FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users Update Self" ON contest_participants FOR UPDATE USING (auth.uid() = user_id);

-- CONTEST SUBMISSIONS
CREATE POLICY "Users view own contest submissions" ON contest_submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own contest submissions" ON contest_submissions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- DISCUSSIONS
CREATE POLICY "Public Read Discussions" ON discussions FOR SELECT USING (true);
CREATE POLICY "Authenticated Post Discussions" ON discussions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users Update Own Discussions" ON discussions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users Delete Own Discussions" ON discussions FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- VIEWS (Drop first to allow column changes)
-- ============================================================================
DROP VIEW IF EXISTS public.user_solved_problems;
DROP VIEW IF EXISTS public.leaderboard;

CREATE VIEW public.leaderboard AS
SELECT 
  u.id as user_id,
  u.raw_user_meta_data->>'full_name' as full_name,
  u.raw_user_meta_data->>'avatar_url' as avatar_url,
  u.raw_user_meta_data->>'year' as year,
  COUNT(DISTINCT CASE WHEN p.difficulty = 'Easy' THEN s.problem_id END) as easy_solved,
  COUNT(DISTINCT CASE WHEN p.difficulty = 'Medium' THEN s.problem_id END) as medium_solved,
  COUNT(DISTINCT CASE WHEN p.difficulty = 'Hard' THEN s.problem_id END) as hard_solved,
  COUNT(DISTINCT s.problem_id) as total_solved,
  MAX(s.created_at) as last_solved_at
FROM public.submissions s
JOIN public.problems p ON s.problem_id = p.id
JOIN auth.users u ON s.user_id = u.id
WHERE s.status = 'Accepted' OR s.all_passed = true
GROUP BY u.id, u.raw_user_meta_data;

GRANT SELECT ON public.leaderboard TO anon, authenticated;

CREATE VIEW public.user_solved_problems AS
SELECT DISTINCT user_id, problem_id
FROM public.submissions
WHERE status = 'Accepted' OR all_passed = true;

GRANT SELECT ON public.user_solved_problems TO anon, authenticated;

-- ============================================================================
-- DONE
-- ============================================================================
