import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * @fileoverview SQLite connection, schema migration, and indexes.
 *
 * SQLite connection + schema management.
 *
 * Path resolution (ephemeral-but-portable):
 *   - WELLNESS_DB_PATH env wins if set.
 *   - On Vercel (read-only FS except /tmp) → /tmp/wellness.db.
 *   - Otherwise → ./data/wellness.db (dev).
 *
 * All access elsewhere goes through the repository, which uses ONLY
 * parameterized statements (no string-concatenated SQL → no SQL injection).
 */

let instance: Database.Database | null = null;

function resolveDbPath(): string {
  const fromEnv = process.env.WELLNESS_DB_PATH?.trim();
  if (fromEnv) return fromEnv;
  if (process.env.VERCEL) return '/tmp/wellness.db';
  return './data/wellness.db';
}

/** Idempotently add a column if an older DB file predates it. */
function ensureColumn(
  db: Database.Database,
  table: string,
  column: string,
  ddl: string,
): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
}

export function migrate(db: Database.Database): void {
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // 1) Tables first (so a defensive column migration can run before indexes).
  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id            TEXT PRIMARY KEY,
      created_at    TEXT NOT NULL,
      display_name  TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT
    );

    CREATE TABLE IF NOT EXISTS entries (
      id                   TEXT PRIMARY KEY,
      created_at           TEXT NOT NULL,
      student_id           TEXT NOT NULL DEFAULT '',
      student_email        TEXT NOT NULL,
      journal_body         TEXT NOT NULL,
      mood_rating          INTEGER NOT NULL,
      exam_type            TEXT,
      exam_date            TEXT,
      days_to_exam         INTEGER,
      sleep_hours          REAL,
      study_hours          REAL,
      engine               TEXT NOT NULL,
      stress_category      TEXT NOT NULL,
      risk_level           TEXT NOT NULL,
      confidence           REAL NOT NULL,
      sentiment            TEXT NOT NULL,
      summary              TEXT NOT NULL,
      stress_triggers      TEXT NOT NULL,
      coping_strategies    TEXT NOT NULL,
      mindfulness_exercise TEXT NOT NULL,
      encouragement        TEXT NOT NULL,
      crisis_flag          INTEGER NOT NULL,
      stress_score         INTEGER NOT NULL DEFAULT 50,
      security_compromise_detected INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id         TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      entry_id   TEXT NOT NULL,
      helpful    INTEGER NOT NULL,
      rating     INTEGER NOT NULL,
      comment    TEXT,
      FOREIGN KEY (entry_id) REFERENCES entries (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id         TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      student_id TEXT NOT NULL,
      entry_id   TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id              TEXT PRIMARY KEY,
      created_at      TEXT NOT NULL,
      conversation_id TEXT NOT NULL,
      role            TEXT NOT NULL,
      content         TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id         TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      kind       TEXT NOT NULL,
      message    TEXT NOT NULL,
      entry_id   TEXT,
      student_id TEXT
    );
  `);

  // 2) Defensive migration for DB files created before student scoping existed.
  ensureColumn(db, 'students', 'password_hash', 'password_hash TEXT');
  ensureColumn(db, 'entries', 'student_id', "student_id TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'entries', 'exam_date', 'exam_date TEXT');
  ensureColumn(db, 'entries', 'days_to_exam', 'days_to_exam INTEGER');
  ensureColumn(db, 'entries', 'stress_score', 'stress_score INTEGER NOT NULL DEFAULT 50');
  ensureColumn(
    db,
    'entries',
    'security_compromise_detected',
    'security_compromise_detected INTEGER NOT NULL DEFAULT 0',
  );
  ensureColumn(db, 'notifications', 'student_id', 'student_id TEXT');

  // 3) Indexes (now that student_id is guaranteed to exist).
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_entries_student     ON entries (student_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_created_at  ON entries (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_entries_category    ON entries (student_id, stress_category);
    CREATE INDEX IF NOT EXISTS idx_entries_risk        ON entries (student_id, risk_level);
    CREATE INDEX IF NOT EXISTS idx_entries_sentiment   ON entries (student_id, sentiment);
    CREATE INDEX IF NOT EXISTS idx_feedback_entry         ON feedback (entry_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_student  ON conversations (student_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation  ON messages (conversation_id, created_at ASC);
    CREATE INDEX IF NOT EXISTS idx_notifications_created  ON notifications (created_at DESC);
  `);
}

export function getDb(): Database.Database {
  if (instance) return instance;
  const path = resolveDbPath();
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new Database(path);
  migrate(db);
  instance = db;
  return db;
}

/** Test seam: swap in an in-memory database. */
export function setDbForTesting(db: Database.Database): void {
  migrate(db);
  instance = db;
}

export function closeDb(): void {
  instance?.close();
  instance = null;
}
