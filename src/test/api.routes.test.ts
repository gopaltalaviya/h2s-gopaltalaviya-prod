import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, setDbForTesting } from '@/lib/server/db';
import { resetRateLimiters } from '@/lib/server/rate-limit';
import { createEntry, createNotification } from '@/lib/server/repository';
import type { Entry } from '@/lib/domain/schemas';
import { POST as reanalyzePOST } from '@/app/api/entries/[id]/reanalyze/route';
import { POST as feedbackPOST } from '@/app/api/feedback/route';
import { GET as meGET } from '@/app/api/me/route';
import { GET as notificationsGET } from '@/app/api/notifications/route';
import { makeAnalysis } from './factories';
import { STUDENT_A, STUDENT_B, cookieFor } from './helpers';

function req(
  url: string,
  identity = STUDENT_A,
  method = 'GET',
  body?: unknown,
) {
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json', cookie: cookieFor(identity) },
    body: body ? JSON.stringify(body) : undefined,
  });
}

function seedEntry(): Entry {
  return createEntry({
    request: { journalBody: 'stressed about exam', moodRating: 2 },
    studentId: STUDENT_A.studentId,
    studentEmail: STUDENT_A.email,
    engine: 'deterministic',
    analysis: makeAnalysis(),
  });
}

beforeEach(() => {
  setDbForTesting(new Database(':memory:'));
  resetRateLimiters();
  delete process.env.ANTHROPIC_API_KEY;
});
afterEach(() => closeDb());

describe('POST /api/entries/[id]/reanalyze', () => {
  it('re-analyses the student’s own entry', async () => {
    const entry = seedEntry();
    const res = await reanalyzePOST(
      req(`http://localhost/api/entries/${entry.id}/reanalyze`, STUDENT_A, 'POST'),
      { params: Promise.resolve({ id: entry.id }) },
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.entry.id).toBe(entry.id);
  });

  it('returns 404 for another student’s entry (scoped)', async () => {
    const entry = seedEntry();
    const res = await reanalyzePOST(
      req(`http://localhost/api/entries/${entry.id}/reanalyze`, STUDENT_B, 'POST'),
      { params: Promise.resolve({ id: entry.id }) },
    );
    expect(res.status).toBe(404);
  });

  it('requires identity (401)', async () => {
    const entry = seedEntry();
    const res = await reanalyzePOST(
      new Request(`http://localhost/api/entries/${entry.id}/reanalyze`, { method: 'POST' }),
      { params: Promise.resolve({ id: entry.id }) },
    );
    expect(res.status).toBe(401);
  });
});

describe('POST /api/feedback', () => {
  it('records feedback on the student’s own entry', async () => {
    const entry = seedEntry();
    const res = await feedbackPOST(
      req('http://localhost/api/feedback', STUDENT_A, 'POST', {
        entryId: entry.id,
        helpful: true,
        rating: 5,
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.feedback.rating).toBe(5);
  });

  it('returns 404 when the entry is not the student’s', async () => {
    const entry = seedEntry();
    const res = await feedbackPOST(
      req('http://localhost/api/feedback', STUDENT_B, 'POST', {
        entryId: entry.id,
        helpful: true,
        rating: 4,
      }),
    );
    expect(res.status).toBe(404);
  });

  it('rejects an unknown key (400)', async () => {
    const entry = seedEntry();
    const res = await feedbackPOST(
      req('http://localhost/api/feedback', STUDENT_A, 'POST', {
        entryId: entry.id,
        helpful: true,
        rating: 4,
        admin: true,
      }),
    );
    expect(res.status).toBe(400);
  });
});

describe('GET /api/me', () => {
  it('returns the identity when present', async () => {
    const res = await meGET(req('http://localhost/api/me'));
    const json = await res.json();
    expect(json.data.identity.email).toBe(STUDENT_A.email);
  });

  it('returns null identity when absent', async () => {
    const res = await meGET(new Request('http://localhost/api/me'));
    const json = await res.json();
    expect(json.data.identity).toBeNull();
  });
});

describe('GET /api/notifications', () => {
  it('lists only the student’s notifications', async () => {
    createNotification({ kind: 'high-risk', message: 'A', entryId: null, studentId: STUDENT_A.studentId });
    createNotification({ kind: 'high-risk', message: 'B', entryId: null, studentId: STUDENT_B.studentId });
    const res = await notificationsGET(req('http://localhost/api/notifications'));
    const json = await res.json();
    expect(json.data.notifications).toHaveLength(1);
  });

  it('requires identity (401)', async () => {
    const res = await notificationsGET(new Request('http://localhost/api/notifications'));
    expect(res.status).toBe(401);
  });
});
