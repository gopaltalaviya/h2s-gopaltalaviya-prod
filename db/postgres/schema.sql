-- ─────────────────────────────────────────────────────────────────────────
-- MindGuard — PostgreSQL schema with Row-Level Security (multi-tenant isolation)
--
-- This is the production-scale backend (activated when DATABASE_URL is set).
-- It mirrors the SQLite schema and ADDS database-enforced per-student isolation
-- via RLS: even a bug in the app layer cannot leak one student's data to another,
-- because the database itself filters every row by the session's student id.
--
-- The app sets the tenant per request:  SET app.student_id = '<uuid>';
-- ─────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS students (
  id           UUID PRIMARY KEY,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  display_name TEXT NOT NULL,
  email        TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS entries (
  id                   UUID PRIMARY KEY,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  student_id           UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  student_email        TEXT NOT NULL,
  journal_body         TEXT NOT NULL,
  mood_rating          INTEGER NOT NULL CHECK (mood_rating BETWEEN 1 AND 5),
  exam_type            TEXT,
  exam_date            DATE,
  days_to_exam         INTEGER,
  sleep_hours          REAL,
  study_hours          REAL,
  engine               TEXT NOT NULL,
  stress_category      TEXT NOT NULL,
  risk_level           TEXT NOT NULL,
  confidence           REAL NOT NULL,
  sentiment            TEXT NOT NULL,
  summary              TEXT NOT NULL,
  stress_triggers      JSONB NOT NULL DEFAULT '[]',
  coping_strategies    JSONB NOT NULL DEFAULT '[]',
  mindfulness_exercise TEXT NOT NULL,
  encouragement        TEXT NOT NULL,
  crisis_flag          BOOLEAN NOT NULL DEFAULT false,
  stress_score         INTEGER NOT NULL DEFAULT 50 CHECK (stress_score BETWEEN 0 AND 100),
  security_compromise_detected BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_entries_student ON entries (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_entries_category ON entries (student_id, stress_category);
CREATE INDEX IF NOT EXISTS idx_entries_risk ON entries (student_id, risk_level);
CREATE INDEX IF NOT EXISTS idx_entries_sentiment ON entries (student_id, sentiment);

CREATE TABLE IF NOT EXISTS feedback (
  id         UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  entry_id   UUID NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  helpful    BOOLEAN NOT NULL,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT
);

CREATE TABLE IF NOT EXISTS conversations (
  id         UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  entry_id   UUID
);

CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  student_id      UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  message    TEXT NOT NULL,
  entry_id   UUID
);

-- ── Row-Level Security: database-enforced per-student isolation ──────────────
ALTER TABLE entries        ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback       ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages       ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications  ENABLE ROW LEVEL SECURITY;

CREATE POLICY entries_isolation ON entries
  USING (student_id = current_setting('app.student_id', true)::uuid);
CREATE POLICY feedback_isolation ON feedback
  USING (student_id = current_setting('app.student_id', true)::uuid);
CREATE POLICY conversations_isolation ON conversations
  USING (student_id = current_setting('app.student_id', true)::uuid);
CREATE POLICY messages_isolation ON messages
  USING (student_id = current_setting('app.student_id', true)::uuid);
CREATE POLICY notifications_isolation ON notifications
  USING (student_id = current_setting('app.student_id', true)::uuid);
