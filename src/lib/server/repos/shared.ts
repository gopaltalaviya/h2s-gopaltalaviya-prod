/**
 * @fileoverview Shared helpers for the data-access layer: the entry row shape,
 * row→domain mapping with Zero-Trust re-validation, and typed query helpers that
 * centralize the `as T` casts so individual repos stay cast-free and readable.
 */
import type Database from 'better-sqlite3';
import { getDb } from '../db';
import { logger } from '../../shared/logger';
import { EntrySchema, type Entry } from '../../domain/schemas';

export interface EntryRow {
  id: string;
  created_at: string;
  student_id: string;
  student_email: string;
  journal_body: string;
  mood_rating: number;
  exam_type: string | null;
  exam_date: string | null;
  days_to_exam: number | null;
  sleep_hours: number | null;
  study_hours: number | null;
  engine: string;
  stress_category: string;
  risk_level: string;
  confidence: number;
  sentiment: string;
  summary: string;
  stress_triggers: string;
  coping_strategies: string;
  mindfulness_exercise: string;
  encouragement: string;
  crisis_flag: number;
  stress_score: number;
  security_compromise_detected: number;
}

export const RISK_ORDER_SQL =
  "CASE risk_level WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END";

export function safeJsonArray(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

/** Map a DB row to a validated `Entry`, or `null` if it fails integrity checks. */
export function rowToEntry(row: EntryRow): Entry | null {
  const candidate = {
    id: row.id,
    createdAt: row.created_at,
    studentId: row.student_id,
    studentEmail: row.student_email,
    journalBody: row.journal_body,
    moodRating: row.mood_rating,
    examType: row.exam_type,
    examDate: row.exam_date,
    daysToExam: row.days_to_exam,
    sleepHours: row.sleep_hours,
    studyHours: row.study_hours,
    engine: row.engine,
    analysis: {
      stressCategory: row.stress_category,
      riskLevel: row.risk_level,
      confidence: row.confidence,
      sentiment: row.sentiment,
      summary: row.summary,
      stressTriggers: safeJsonArray(row.stress_triggers),
      copingStrategies: safeJsonArray(row.coping_strategies),
      mindfulnessExercise: row.mindfulness_exercise,
      encouragement: row.encouragement,
      crisisFlag: row.crisis_flag === 1,
      stressScore: row.stress_score,
      securityCompromiseDetected: row.security_compromise_detected === 1,
    },
  };
  const parsed = EntrySchema.safeParse(candidate);
  if (!parsed.success) {
    logger.error('repository', 'skipped corrupted entry row', { id: row.id });
    return null;
  }
  return parsed.data;
}

// ── Typed query helpers (one place for the `as T` casts) ─────────────────────

/** Run a SELECT returning many rows, typed as `T[]`. */
export function all<T>(sql: string, ...params: unknown[]): T[] {
  return getDb()
    .prepare(sql)
    .all(...(params as never[])) as T[];
}

/** Run a SELECT returning one row, typed as `T | undefined`. */
export function get<T>(sql: string, ...params: unknown[]): T | undefined {
  return getDb()
    .prepare(sql)
    .get(...(params as never[])) as T | undefined;
}

/** Run an INSERT/UPDATE/DELETE. */
export function run(sql: string, ...params: unknown[]): Database.RunResult {
  return getDb()
    .prepare(sql)
    .run(...(params as never[]));
}

/** Convenience for `SELECT COUNT(*) AS n ...` — guarantees a number (no `!`). */
export function count(sql: string, ...params: unknown[]): number {
  return get<{ n: number }>(sql, ...params)?.n ?? 0;
}
