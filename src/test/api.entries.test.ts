import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, setDbForTesting } from '@/lib/server/db';
import { appCache } from '@/lib/server/cache';
import { createEntry } from '@/lib/server/repository';
import type { Analysis, AnalyzeRequest } from '@/lib/domain/schemas';
import { GET, POST } from '@/app/api/entries/route';
import { STUDENT_A, STUDENT_B, cookieFor } from './helpers';

function analysis(over: Partial<Analysis> = {}): Analysis {
  return {
    stressCategory: 'burnout',
    riskLevel: 'high',
    confidence: 0.7,
    sentiment: 'negative',
    summary: 's',
    stressTriggers: ['tired'],
    copingStrategies: ['rest'],
    mindfulnessExercise: 'breathe',
    encouragement: 'keep going',
    crisisFlag: false,
    stressScore: 55,
    securityCompromiseDetected: false,
    ...over,
  };
}

const request: AnalyzeRequest = { journalBody: 'tired and drained', moodRating: 2 };

function seedFor(studentId: string, over: Partial<Analysis> = {}) {
  createEntry({
    request,
    studentId,
    studentEmail: `${studentId}@example.com`,
    engine: 'deterministic',
    analysis: analysis(over),
  });
}

function get(qs: string, cookie = cookieFor(STUDENT_A)) {
  return new Request(`http://localhost/api/entries?${qs}`, {
    headers: { cookie },
  });
}

beforeEach(() => {
  setDbForTesting(new Database(':memory:'));
  appCache.invalidateAll();
  seedFor(STUDENT_A.studentId);
  seedFor(STUDENT_A.studentId);
  seedFor(STUDENT_A.studentId, { stressCategory: 'exam-anxiety', riskLevel: 'low' });
  seedFor(STUDENT_B.studentId); // must NOT leak into A's view
});

afterEach(() => closeDb());

describe('GET /api/entries', () => {
  it('requires identity (401)', async () => {
    const res = await GET(new Request('http://localhost/api/entries?page=1'));
    expect(res.status).toBe(401);
  });

  it('lists only the current student’s entries with analytics', async () => {
    const res = await GET(get('page=1&pageSize=10&sort=newest'));
    const json = await res.json();
    expect(json.data.total).toBe(3); // A has 3, B's entry excluded
    expect(json.data.analytics.totalEntries).toBe(3);
    expect(json.data.analytics.byCategory.burnout).toBe(2);
    expect(json.data.analytics.moodTrend.length).toBeGreaterThan(0);
  });

  it('filters by category', async () => {
    const json = await (
      await GET(get('page=1&pageSize=10&sort=newest&category=exam-anxiety'))
    ).json();
    expect(json.data.total).toBe(1);
    expect(json.data.entries[0].analysis.stressCategory).toBe('exam-anxiety');
  });

  it('paginates', async () => {
    const json = await (await GET(get('page=1&pageSize=2&sort=newest'))).json();
    expect(json.data.entries).toHaveLength(2);
    expect(json.data.totalPages).toBe(2);
  });

  it('rejects invalid query params with 400', async () => {
    expect((await GET(get('page=0&pageSize=10'))).status).toBe(400);
  });

  it('returns 405 for unsupported verbs', async () => {
    expect((await POST()).status).toBe(405);
  });
});
