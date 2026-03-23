-- Create Contests Table
CREATE TABLE IF NOT EXISTS contests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Contest Problems Table (Link Table)
CREATE TABLE IF NOT EXISTS contest_problems (
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
  points INT DEFAULT 100,
  "order" INT DEFAULT 0,
  PRIMARY KEY (contest_id, problem_id)
);

-- Create Contest Participants Table
CREATE TABLE IF NOT EXISTS contest_participants (
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  score INT DEFAULT 0,
  last_submission_time TIMESTAMPTZ,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (contest_id, user_id)
);

-- Create Contest Submissions Table
CREATE TABLE IF NOT EXISTS contest_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  contest_id UUID REFERENCES contests(id) ON DELETE CASCADE,
  problem_id UUID REFERENCES problems(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id TEXT UNIQUE,
  code TEXT, -- Nullable for cleanup
  language TEXT NOT NULL,
  status TEXT DEFAULT 'Pending' NOT NULL, -- 'Pending', 'Accepted', 'Wrong Answer', 'Runtime Error', 'Time Limit Exceeded'
  test_cases_passed INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_contest_submissions_contest_user ON contest_submissions(contest_id, user_id);
CREATE INDEX IF NOT EXISTS idx_contest_participants_contest_score ON contest_participants(contest_id, score DESC, last_submission_time ASC);

-- RLS Policies (Optional but Recommended)
ALTER TABLE contests ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE contest_submissions ENABLE ROW LEVEL SECURITY;

-- Simple policies for now (Open reads, authenticated creates/updates where appropriate)
-- Adjust as needed for specific security requirements

-- Contests: Everyone can read, Only specific users can create (handled in app logic usually, or policy)
CREATE POLICY "Public Read Contests" ON contests FOR SELECT USING (true);
CREATE POLICY "Admin Insert Contests" ON contests FOR INSERT WITH CHECK (auth.uid() IN (SELECT id FROM auth.users WHERE email = 'your_superuser_email_here')); -- Placeholder, or manage via app

-- Contest Problems: Public Read
CREATE POLICY "Public Read Contest Problems" ON contest_problems FOR SELECT USING (true);

-- Contest Participants: Public Read
CREATE POLICY "Public Read Contest Participants" ON contest_participants FOR SELECT USING (true);
CREATE POLICY "User Join Contest" ON contest_participants FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Contest Submissions: Users can see their own, specific fields public?
-- Usually for leaderboard we verify scores, but for viewing code, strict.
CREATE POLICY "Users view own submissions" ON contest_submissions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own submissions" ON contest_submissions FOR INSERT WITH CHECK (auth.uid() = user_id);
