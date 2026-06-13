import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, getDb, setDbForTesting } from '@/lib/server/db';
import {
  addMessage,
  computeAnalyticsScoped,
  createConversation,
  createEntry,
  createFeedback,
  createNotification,
  getConversation,
  getEntry,
  listEntries,
  listMessages,
  listNotifications,
  updateEntryAnalysis,
} from '@/lib/server/repository';
import type { Analysis, AnalyzeRequest } from '@/lib/domain/schemas';

const A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

function analysis(over: Partial<Analysis> = {}): Analysis {
  return {
    stressCategory: 'exam-anxiety',
    riskLevel: 'high',
    confidence: 0.7,
    sentiment: 'negative',
    summary: 'Summary text',
    stressTriggers: ['exam'],
    copingStrategies: ['Breathe'],
    mindfulnessExercise: 'Box breathing',
    encouragement: 'You can do it',
    crisisFlag: false,
    stressScore: 55,
    securityCompromiseDetected: false,
    ...over,
  };
}

const request: AnalyzeRequest = {
  journalBody: 'exam stress today',
  moodRating: 2,
};

function add(studentId: string, over: Partial<Analysis> = {}) {
  return createEntry({
    request,
    studentId,
    studentEmail: `${studentId}@example.com`,
    engine: 'deterministic',
    analysis: analysis(over),
  });
}

beforeEach(() => setDbForTesting(new Database(':memory:')));
afterEach(() => closeDb());

describe('repository', () => {
  it('creates and reads back a validated, scoped entry', () => {
    const created = add(A);
    expect(getEntry(created.id, A)?.id).toBe(created.id);
    // Scoping: another student cannot read it.
    expect(getEntry(created.id, B)).toBeNull();
  });

  it('isolates list + analytics per student (C1)', () => {
    add(A, { stressCategory: 'burnout' });
    add(A, { stressCategory: 'exam-anxiety' });
    add(B, { stressCategory: 'self-doubt' });

    const listA = listEntries(A, { page: 1, pageSize: 10, sort: 'newest' });
    expect(listA.total).toBe(2);
    expect(listA.entries.every((e) => e.studentId === A)).toBe(true);

    const analyticsA = computeAnalyticsScoped(A);
    expect(analyticsA.totalEntries).toBe(2);
    expect(analyticsA.byCategory.burnout).toBe(1);

    const analyticsB = computeAnalyticsScoped(B);
    expect(analyticsB.totalEntries).toBe(1);
    expect(analyticsB.byCategory['self-doubt']).toBe(1);
  });

  it('filters and paginates within a student', () => {
    add(A, { stressCategory: 'exam-anxiety' });
    add(A, { stressCategory: 'exam-anxiety' });
    add(A, { stressCategory: 'burnout' });

    const filtered = listEntries(A, {
      page: 1,
      pageSize: 10,
      sort: 'newest',
      category: 'exam-anxiety',
    });
    expect(filtered.total).toBe(2);

    const paged = listEntries(A, { page: 1, pageSize: 1, sort: 'newest' });
    expect(paged.entries).toHaveLength(1);
    expect(paged.totalPages).toBe(3);
  });

  it('searches journal text safely (parameterized)', () => {
    createEntry({
      request: { journalBody: 'unique-needle-xyz here', moodRating: 2 },
      studentId: A,
      studentEmail: 'a@example.com',
      engine: 'deterministic',
      analysis: analysis(),
    });
    expect(
      listEntries(A, { page: 1, pageSize: 10, sort: 'newest', search: 'needle-xyz' })
        .total,
    ).toBe(1);

    const injection = listEntries(A, {
      page: 1,
      pageSize: 10,
      sort: 'newest',
      search: "'; DROP TABLE entries; --",
    });
    expect(injection.total).toBe(0);
    expect(computeAnalyticsScoped(A).totalEntries).toBe(1); // table intact
  });

  it('updates an entry analysis on re-analyse (scoped)', () => {
    const created = add(A);
    expect(
      updateEntryAnalysis(created.id, B, 'deterministic', analysis({ riskLevel: 'low' })),
    ).toBeNull();
    const updated = updateEntryAnalysis(created.id, A, 'deterministic', analysis({ riskLevel: 'low' }));
    expect(updated?.analysis.riskLevel).toBe('low');
  });

  it('skips corrupted rows instead of surfacing bad data', () => {
    add(A);
    getDb()
      .prepare(
        `INSERT INTO entries (
          id, created_at, student_id, student_email, journal_body, mood_rating,
          exam_type, sleep_hours, study_hours, engine, stress_category, risk_level,
          confidence, sentiment, summary, stress_triggers, coping_strategies,
          mindfulness_exercise, encouragement, crisis_flag
        ) VALUES (
          '22222222-2222-2222-2222-222222222222', '2026-01-01T00:00:00.000Z',
          @sid, 'x@y.com', 'body', 3, NULL, NULL, NULL, 'deterministic',
          'NOT_A_CATEGORY', 'high', 0.5, 'negative', 's', '[]', '["c"]',
          'm', 'e', 0
        )`,
      )
      .run({ sid: A });

    const list = listEntries(A, { page: 1, pageSize: 10, sort: 'newest' });
    expect(list.total).toBe(2); // count includes the row
    expect(list.entries).toHaveLength(1); // corrupted row not surfaced
  });

  it('persists feedback and scoped notifications', () => {
    const created = add(A);
    expect(createFeedback({ entryId: created.id, helpful: true, rating: 5 }).rating).toBe(5);

    createNotification({ kind: 'high-risk', message: 'test', entryId: created.id, studentId: A });
    expect(listNotifications(A)).toHaveLength(1);
    expect(listNotifications(B)).toHaveLength(0); // scoped
  });

  it('stores and reads a scoped conversation thread', () => {
    const convId = createConversation(A, null);
    expect(getConversation(convId, A)?.id).toBe(convId);
    expect(getConversation(convId, B)).toBeNull(); // scoped

    addMessage(convId, 'user', 'hi');
    addMessage(convId, 'assistant', 'hello');
    const msgs = listMessages(convId);
    expect(msgs.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('builds a mood-over-time trend', () => {
    createEntry({
      request,
      studentId: A,
      studentEmail: 'a@example.com',
      engine: 'deterministic',
      analysis: analysis(),
      createdAt: '2026-01-01T08:00:00.000Z',
    });
    createEntry({
      request,
      studentId: A,
      studentEmail: 'a@example.com',
      engine: 'deterministic',
      analysis: analysis(),
      createdAt: '2026-01-02T08:00:00.000Z',
    });
    const trend = computeAnalyticsScoped(A).moodTrend;
    expect(trend).toHaveLength(2);
    expect(trend[0]?.date).toBe('2026-01-01');
  });
});
