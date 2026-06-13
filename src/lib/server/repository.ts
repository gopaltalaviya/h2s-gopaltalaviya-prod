import { randomUUID } from 'node:crypto';
import { getDb } from './db';
import { daysUntilExam } from '../domain/exam';
import {
  AnalyticsSchema,
  ChatMessageSchema,
  EntrySchema,
  FeedbackSchema,
  NotificationSchema,
  RISK_LEVELS,
  SENTIMENTS,
  STRESS_CATEGORIES,
  type Analysis,
  type Analytics,
  type AnalyzeRequest,
  type ChatMessage,
  type ChatRole,
  type EntriesPage,
  type EntriesQuery,
  type Engine,
  type Entry,
  type Feedback,
  type FeedbackRequest,
  type Identity,
  type Notification,
  type RiskLevel,
  type Sentiment,
  type StressCategory,
} from '../domain/schemas';

/**
 * Data-access layer. EVERY statement is parameterized → SQL injection is
 * structurally impossible. Every read is SCOPED by studentId (C1 fix) and rows
 * are re-validated through zod on read; a corrupted row is SKIPPED, never
 * surfaced (Zero-Trust integrity).
 */

// ── Students / identity ──────────────────────────────────────────────────────

interface StudentRow {
  id: string;
  display_name: string;
  email: string;
}

export function getStudentByEmail(email: string): Identity | null {
  const row = getDb()
    .prepare('SELECT id, display_name, email FROM students WHERE email = ?')
    .get(email) as StudentRow | undefined;
  return row
    ? { studentId: row.id, displayName: row.display_name, email: row.email }
    : null;
}

export function upsertStudent(displayName: string, email: string): Identity {
  const db = getDb();
  const existing = getStudentByEmail(email);
  if (existing) {
    db.prepare('UPDATE students SET display_name = ? WHERE id = ?').run(
      displayName,
      existing.studentId,
    );
    return { ...existing, displayName };
  }
  const id = randomUUID();
  db.prepare(
    'INSERT INTO students (id, created_at, display_name, email) VALUES (?,?,?,?)',
  ).run(id, new Date().toISOString(), displayName, email);
  return { studentId: id, displayName, email };
}

// ── Entry row mapping ────────────────────────────────────────────────────────

interface EntryRow {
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

function safeJsonArray(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function rowToEntry(row: EntryRow): Entry | null {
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
    console.error('[repository] skipped corrupted entry row', row.id);
    return null;
  }
  return parsed.data;
}

// ── Entry writes ─────────────────────────────────────────────────────────────

export function createEntry(args: {
  request: AnalyzeRequest;
  studentId: string;
  studentEmail: string;
  engine: Engine;
  analysis: Analysis;
  id?: string;
  createdAt?: string;
}): Entry {
  const examDate = args.request.examDate ?? null;
  const computedDays = examDate ? daysUntilExam(examDate) : null;
  const daysToExam =
    computedDays !== null && !Number.isNaN(computedDays) ? computedDays : null;

  const entry: Entry = EntrySchema.parse({
    id: args.id ?? randomUUID(),
    createdAt: args.createdAt ?? new Date().toISOString(),
    studentId: args.studentId,
    studentEmail: args.studentEmail,
    journalBody: args.request.journalBody,
    moodRating: args.request.moodRating,
    examType: args.request.examType ?? null,
    examDate,
    daysToExam,
    sleepHours: args.request.sleepHours ?? null,
    studyHours: args.request.studyHours ?? null,
    engine: args.engine,
    analysis: args.analysis,
  });

  getDb()
    .prepare(
      `INSERT INTO entries (
        id, created_at, student_id, student_email, journal_body, mood_rating,
        exam_type, exam_date, days_to_exam, sleep_hours, study_hours, engine,
        stress_category, risk_level, confidence, sentiment, summary,
        stress_triggers, coping_strategies, mindfulness_exercise, encouragement,
        crisis_flag, stress_score, security_compromise_detected
      ) VALUES (
        @id, @createdAt, @studentId, @studentEmail, @journalBody, @moodRating,
        @examType, @examDate, @daysToExam, @sleepHours, @studyHours, @engine,
        @stressCategory, @riskLevel, @confidence, @sentiment, @summary,
        @stressTriggers, @copingStrategies, @mindfulnessExercise, @encouragement,
        @crisisFlag, @stressScore, @securityCompromiseDetected
      )`,
    )
    .run({
      id: entry.id,
      createdAt: entry.createdAt,
      studentId: entry.studentId,
      studentEmail: entry.studentEmail,
      journalBody: entry.journalBody,
      moodRating: entry.moodRating,
      examType: entry.examType,
      examDate: entry.examDate,
      daysToExam: entry.daysToExam,
      sleepHours: entry.sleepHours,
      studyHours: entry.studyHours,
      engine: entry.engine,
      stressCategory: entry.analysis.stressCategory,
      riskLevel: entry.analysis.riskLevel,
      confidence: entry.analysis.confidence,
      sentiment: entry.analysis.sentiment,
      summary: entry.analysis.summary,
      stressTriggers: JSON.stringify(entry.analysis.stressTriggers),
      copingStrategies: JSON.stringify(entry.analysis.copingStrategies),
      mindfulnessExercise: entry.analysis.mindfulnessExercise,
      encouragement: entry.analysis.encouragement,
      crisisFlag: entry.analysis.crisisFlag ? 1 : 0,
      stressScore: entry.analysis.stressScore,
      securityCompromiseDetected: entry.analysis.securityCompromiseDetected ? 1 : 0,
    });
  return entry;
}

/** Scoped read — only returns the entry if it belongs to this student. */
export function getEntry(id: string, studentId: string): Entry | null {
  const row = getDb()
    .prepare('SELECT * FROM entries WHERE id = ? AND student_id = ?')
    .get(id, studentId) as EntryRow | undefined;
  return row ? rowToEntry(row) : null;
}

export function updateEntryAnalysis(
  id: string,
  studentId: string,
  engine: Engine,
  analysis: Analysis,
): Entry | null {
  const result = getDb()
    .prepare(
      `UPDATE entries SET
         engine = @engine, stress_category = @stressCategory,
         risk_level = @riskLevel, confidence = @confidence,
         sentiment = @sentiment, summary = @summary,
         stress_triggers = @stressTriggers, coping_strategies = @copingStrategies,
         mindfulness_exercise = @mindfulnessExercise, encouragement = @encouragement,
         crisis_flag = @crisisFlag, stress_score = @stressScore,
         security_compromise_detected = @securityCompromiseDetected
       WHERE id = @id AND student_id = @studentId`,
    )
    .run({
      id,
      studentId,
      engine,
      stressCategory: analysis.stressCategory,
      riskLevel: analysis.riskLevel,
      confidence: analysis.confidence,
      sentiment: analysis.sentiment,
      summary: analysis.summary,
      stressTriggers: JSON.stringify(analysis.stressTriggers),
      copingStrategies: JSON.stringify(analysis.copingStrategies),
      mindfulnessExercise: analysis.mindfulnessExercise,
      encouragement: analysis.encouragement,
      crisisFlag: analysis.crisisFlag ? 1 : 0,
      stressScore: analysis.stressScore,
      securityCompromiseDetected: analysis.securityCompromiseDetected ? 1 : 0,
    });
  if (result.changes === 0) return null;
  return getEntry(id, studentId);
}

const RISK_ORDER_SQL =
  "CASE risk_level WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END";

export function listEntries(studentId: string, query: EntriesQuery): EntriesPage {
  const where: string[] = ['student_id = @studentId'];
  const params: Record<string, string> = { studentId };

  if (query.category) {
    where.push('stress_category = @category');
    params.category = query.category;
  }
  if (query.riskLevel) {
    where.push('risk_level = @riskLevel');
    params.riskLevel = query.riskLevel;
  }
  if (query.sentiment) {
    where.push('sentiment = @sentiment');
    params.sentiment = query.sentiment;
  }
  if (query.search) {
    // Escape LIKE wildcards so a literal % or _ matches literally.
    const escaped = query.search.replace(/[\\%_]/g, (c) => `\\${c}`);
    where.push(
      "(journal_body LIKE @search ESCAPE '\\' OR summary LIKE @search ESCAPE '\\')",
    );
    params.search = `%${escaped}%`;
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const orderSql =
    query.sort === 'risk'
      ? `ORDER BY ${RISK_ORDER_SQL} ASC, created_at DESC`
      : 'ORDER BY created_at DESC';

  const db = getDb();
  const total = (
    db.prepare(`SELECT COUNT(*) AS n FROM entries ${whereSql}`).get(params) as {
      n: number;
    }
  ).n;

  const offset = (query.page - 1) * query.pageSize;
  const rows = db
    .prepare(`SELECT * FROM entries ${whereSql} ${orderSql} LIMIT @limit OFFSET @offset`)
    .all({ ...params, limit: query.pageSize, offset }) as EntryRow[];

  const entries = rows.map(rowToEntry).filter((e): e is Entry => e !== null);

  return {
    entries,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

// ── Analytics via SQL GROUP BY (fixes M6: no full-table in-memory scan) ───────

function zeroRecord<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const set = new Set(dates);
  const today = new Date();
  let streak = 0;
  // Walk backwards from today (UTC) while a journal exists for that day.
  for (let i = 0; i < 366; i += 1) {
    const d = new Date(today.getTime() - i * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    if (set.has(key)) streak += 1;
    else if (i === 0) continue; // allow "no entry yet today" without breaking streak
    else break;
  }
  return streak;
}

export function computeAnalyticsScoped(studentId: string): Analytics {
  const db = getDb();
  const scope = { studentId };

  const byCategory = zeroRecord<StressCategory>(STRESS_CATEGORIES);
  for (const r of db
    .prepare(
      'SELECT stress_category AS k, COUNT(*) AS n FROM entries WHERE student_id = @studentId GROUP BY stress_category',
    )
    .all(scope) as Array<{ k: string; n: number }>) {
    if (r.k in byCategory) byCategory[r.k as StressCategory] = r.n;
  }

  const byRisk = zeroRecord<RiskLevel>(RISK_LEVELS);
  for (const r of db
    .prepare(
      'SELECT risk_level AS k, COUNT(*) AS n FROM entries WHERE student_id = @studentId GROUP BY risk_level',
    )
    .all(scope) as Array<{ k: string; n: number }>) {
    if (r.k in byRisk) byRisk[r.k as RiskLevel] = r.n;
  }

  const bySentiment = zeroRecord<Sentiment>(SENTIMENTS);
  for (const r of db
    .prepare(
      'SELECT sentiment AS k, COUNT(*) AS n FROM entries WHERE student_id = @studentId GROUP BY sentiment',
    )
    .all(scope) as Array<{ k: string; n: number }>) {
    if (r.k in bySentiment) bySentiment[r.k as Sentiment] = r.n;
  }

  const agg = db
    .prepare(
      'SELECT COUNT(*) AS total, AVG(mood_rating) AS avgMood FROM entries WHERE student_id = @studentId',
    )
    .get(scope) as { total: number; avgMood: number | null };

  const moodTrend = (
    db
      .prepare(
        `SELECT date(created_at) AS d, AVG(mood_rating) AS avgMood, COUNT(*) AS n
         FROM entries WHERE student_id = @studentId
         GROUP BY date(created_at) ORDER BY d ASC`,
      )
      .all(scope) as Array<{ d: string; avgMood: number; n: number }>
  ).map((r) => ({
    date: r.d,
    averageMood: Math.round(r.avgMood * 100) / 100,
    count: r.n,
  }));

  // Triggers: read ONLY the small JSON column (not full rows).
  const triggerCounts = new Map<string, number>();
  for (const r of db
    .prepare(
      'SELECT stress_triggers AS t FROM entries WHERE student_id = @studentId',
    )
    .all(scope) as Array<{ t: string }>) {
    const arr = safeJsonArray(r.t);
    if (Array.isArray(arr)) {
      for (const trig of arr) {
        if (typeof trig === 'string') {
          triggerCounts.set(trig, (triggerCounts.get(trig) ?? 0) + 1);
        }
      }
    }
  }
  const topTriggers = [...triggerCounts.entries()]
    .map(([trigger, count]) => ({ trigger, count }))
    .sort((a, b) => b.count - a.count || a.trigger.localeCompare(b.trigger))
    .slice(0, 5);

  const distinctDates = (
    db
      .prepare(
        'SELECT DISTINCT date(created_at) AS d FROM entries WHERE student_id = @studentId',
      )
      .all(scope) as Array<{ d: string }>
  ).map((r) => r.d);

  return AnalyticsSchema.parse({
    totalEntries: agg.total,
    byCategory,
    byRisk,
    bySentiment,
    averageMood: agg.avgMood ? Math.round(agg.avgMood * 100) / 100 : 0,
    topTriggers,
    moodTrend,
    currentStreakDays: computeStreak(distinctDates),
  });
}

// ── Feedback ─────────────────────────────────────────────────────────────────

export function createFeedback(request: FeedbackRequest): Feedback {
  const feedback: Feedback = FeedbackSchema.parse({
    ...request,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  });
  getDb()
    .prepare(
      `INSERT INTO feedback (id, created_at, entry_id, helpful, rating, comment)
       VALUES (@id, @createdAt, @entryId, @helpful, @rating, @comment)`,
    )
    .run({
      id: feedback.id,
      createdAt: feedback.createdAt,
      entryId: feedback.entryId,
      helpful: feedback.helpful ? 1 : 0,
      rating: feedback.rating,
      comment: feedback.comment ?? null,
    });
  return feedback;
}

// ── Notifications (persisted SYNCHRONOUSLY by callers → no fire-and-forget loss)

export function createNotification(input: {
  kind: Notification['kind'];
  message: string;
  entryId: string | null;
  studentId?: string | null;
}): Notification {
  const notification: Notification = NotificationSchema.parse({
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    kind: input.kind,
    message: input.message,
    entryId: input.entryId,
  });
  getDb()
    .prepare(
      `INSERT INTO notifications (id, created_at, kind, message, entry_id, student_id)
       VALUES (@id, @createdAt, @kind, @message, @entryId, @studentId)`,
    )
    .run({
      id: notification.id,
      createdAt: notification.createdAt,
      kind: notification.kind,
      message: notification.message,
      entryId: notification.entryId,
      studentId: input.studentId ?? null,
    });
  return notification;
}

export function listNotifications(studentId: string, limit = 50): Notification[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM notifications
       WHERE student_id = ? OR student_id IS NULL
       ORDER BY created_at DESC LIMIT ?`,
    )
    .all(studentId, limit) as Array<{
    id: string;
    created_at: string;
    kind: string;
    message: string;
    entry_id: string | null;
  }>;
  return rows
    .map((row) => {
      const parsed = NotificationSchema.safeParse({
        id: row.id,
        createdAt: row.created_at,
        kind: row.kind,
        message: row.message,
        entryId: row.entry_id,
      });
      return parsed.success ? parsed.data : null;
    })
    .filter((n): n is Notification => n !== null);
}

// ── Conversations + messages (companion chat) ────────────────────────────────

export function createConversation(
  studentId: string,
  entryId: string | null,
): string {
  const id = randomUUID();
  getDb()
    .prepare(
      'INSERT INTO conversations (id, created_at, student_id, entry_id) VALUES (?,?,?,?)',
    )
    .run(id, new Date().toISOString(), studentId, entryId);
  return id;
}

export function getConversation(
  id: string,
  studentId: string,
): { id: string; entryId: string | null } | null {
  const row = getDb()
    .prepare('SELECT id, entry_id FROM conversations WHERE id = ? AND student_id = ?')
    .get(id, studentId) as { id: string; entry_id: string | null } | undefined;
  return row ? { id: row.id, entryId: row.entry_id } : null;
}

export function addMessage(
  conversationId: string,
  role: ChatRole,
  content: string,
): ChatMessage {
  const message: ChatMessage = ChatMessageSchema.parse({
    id: randomUUID(),
    conversationId,
    role,
    content,
    createdAt: new Date().toISOString(),
  });
  getDb()
    .prepare(
      'INSERT INTO messages (id, created_at, conversation_id, role, content) VALUES (?,?,?,?,?)',
    )
    .run(message.id, message.createdAt, conversationId, role, content);
  return message;
}

export function listMessages(conversationId: string): ChatMessage[] {
  const rows = getDb()
    .prepare(
      'SELECT id, created_at, conversation_id, role, content FROM messages WHERE conversation_id = ? ORDER BY created_at ASC',
    )
    .all(conversationId) as Array<{
    id: string;
    created_at: string;
    conversation_id: string;
    role: string;
    content: string;
  }>;
  return rows
    .map((row) =>
      ChatMessageSchema.safeParse({
        id: row.id,
        conversationId: row.conversation_id,
        role: row.role,
        content: row.content,
        createdAt: row.created_at,
      }),
    )
    .filter((r) => r.success)
    .map((r) => r.data);
}

/** Lightweight recent-entry context for the companion (scoped). */
export function recentEntries(studentId: string, limit = 5): Entry[] {
  const rows = getDb()
    .prepare(
      'SELECT * FROM entries WHERE student_id = ? ORDER BY created_at DESC LIMIT ?',
    )
    .all(studentId, limit) as EntryRow[];
  return rows.map(rowToEntry).filter((e): e is Entry => e !== null);
}

export function countEntries(studentId: string): number {
  return (
    getDb()
      .prepare('SELECT COUNT(*) AS n FROM entries WHERE student_id = ?')
      .get(studentId) as { n: number }
  ).n;
}

export function countAllEntries(): number {
  return (getDb().prepare('SELECT COUNT(*) AS n FROM entries').get() as { n: number })
    .n;
}
