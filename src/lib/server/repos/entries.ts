/** @fileoverview Entries repository: create, scoped read/update, list, trends. */
import { randomUUID } from 'node:crypto';
import { all, count, get, run, rowToEntry, RISK_ORDER_SQL, type EntryRow } from './shared';
import { daysUntilExam } from '../../domain/exam';
import {
  EntrySchema,
  type Analysis,
  type AnalyzeRequest,
  type EntriesPage,
  type EntriesQuery,
  type Engine,
  type Entry,
} from '../../domain/schemas';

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

  run(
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
    {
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
    },
  );
  return entry;
}

/** Scoped read — only returns the entry if it belongs to this student. */
export function getEntry(id: string, studentId: string): Entry | null {
  const row = get<EntryRow>(
    'SELECT * FROM entries WHERE id = ? AND student_id = ?',
    id,
    studentId,
  );
  return row ? rowToEntry(row) : null;
}

export function updateEntryAnalysis(
  id: string,
  studentId: string,
  engine: Engine,
  analysis: Analysis,
): Entry | null {
  const result = run(
    `UPDATE entries SET
       engine = @engine, stress_category = @stressCategory,
       risk_level = @riskLevel, confidence = @confidence,
       sentiment = @sentiment, summary = @summary,
       stress_triggers = @stressTriggers, coping_strategies = @copingStrategies,
       mindfulness_exercise = @mindfulnessExercise, encouragement = @encouragement,
       crisis_flag = @crisisFlag, stress_score = @stressScore,
       security_compromise_detected = @securityCompromiseDetected
     WHERE id = @id AND student_id = @studentId`,
    {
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
    },
  );
  if (result.changes === 0) return null;
  return getEntry(id, studentId);
}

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

  const total = count(`SELECT COUNT(*) AS n FROM entries ${whereSql}`, params);

  const offset = (query.page - 1) * query.pageSize;
  const rows = all<EntryRow>(
    `SELECT * FROM entries ${whereSql} ${orderSql} LIMIT @limit OFFSET @offset`,
    { ...params, limit: query.pageSize, offset },
  );

  const entries = rows.map(rowToEntry).filter((e): e is Entry => e !== null);

  return {
    entries,
    page: query.page,
    pageSize: query.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

/** Lightweight recent-entry context for the companion (scoped). */
export function recentEntries(studentId: string, limit = 5): Entry[] {
  const rows = all<EntryRow>(
    'SELECT * FROM entries WHERE student_id = ? ORDER BY created_at DESC LIMIT ?',
    studentId,
    limit,
  );
  return rows.map(rowToEntry).filter((e): e is Entry => e !== null);
}

export function countEntries(studentId: string): number {
  return count('SELECT COUNT(*) AS n FROM entries WHERE student_id = ?', studentId);
}

export function countAllEntries(): number {
  return count('SELECT COUNT(*) AS n FROM entries');
}

/** True when the last 3 distinct journalling days show a strictly falling mood. */
export function detectDowntrend(studentId: string): boolean {
  const rows = all<{ m: number }>(
    `SELECT AVG(mood_rating) AS m FROM entries WHERE student_id = ?
     GROUP BY date(created_at) ORDER BY date(created_at) DESC LIMIT 3`,
    studentId,
  );
  if (rows.length < 3) return false;
  const [recent, mid, old] = rows;
  return Boolean(recent && mid && old && recent.m < mid.m && mid.m < old.m);
}
