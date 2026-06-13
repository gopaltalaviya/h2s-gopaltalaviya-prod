import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { closeDb, setDbForTesting } from '@/lib/server/db';
import { resetRateLimiters } from '@/lib/server/rate-limit';
import { hashPassword, verifyPassword } from '@/lib/server/password';
import { GET, POST } from '@/app/api/identify/route';

function identify(body: unknown) {
  return new Request('http://localhost/api/identify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  setDbForTesting(new Database(':memory:'));
  resetRateLimiters();
});
afterEach(() => closeDb());

describe('password hashing', () => {
  it('verifies the correct password and rejects a wrong one', () => {
    const hash = hashPassword('correct horse battery');
    expect(hash).toContain(':'); // salt:hash, not plaintext
    expect(hash).not.toContain('correct');
    expect(verifyPassword('correct horse battery', hash)).toBe(true);
    expect(verifyPassword('wrong', hash)).toBe(false);
    expect(verifyPassword('x', null)).toBe(false);
  });

  it('produces a unique salt per hash', () => {
    expect(hashPassword('same')).not.toBe(hashPassword('same'));
  });
});

describe('POST /api/identify (signup + login)', () => {
  const creds = { email: 'jo@example.com', password: 'super-secret-1' };

  it('signs up a new account and sets a cookie', async () => {
    const res = await POST(identify({ mode: 'signup', displayName: 'Jo', ...creds }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.identity.email).toBe(creds.email);
    expect(res.headers.get('Set-Cookie')).toContain('mg_student=');
  });

  it('rejects duplicate signup with 409', async () => {
    await POST(identify({ mode: 'signup', displayName: 'Jo', ...creds }));
    const res = await POST(identify({ mode: 'signup', displayName: 'Jo', ...creds }));
    expect(res.status).toBe(409);
  });

  it('rejects a weak password (400)', async () => {
    const res = await POST(
      identify({ mode: 'signup', displayName: 'Jo', email: 'a@b.com', password: 'short' }),
    );
    expect(res.status).toBe(400);
  });

  it('logs in with correct credentials', async () => {
    await POST(identify({ mode: 'signup', displayName: 'Jo', ...creds }));
    const res = await POST(identify({ mode: 'login', ...creds }));
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with a generic 401', async () => {
    await POST(identify({ mode: 'signup', displayName: 'Jo', ...creds }));
    const res = await POST(identify({ mode: 'login', email: creds.email, password: 'nope' }));
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error.message).toBe('Invalid email or password.');
  });

  it('rejects an unknown email with the SAME generic 401 (no enumeration)', async () => {
    const res = await POST(identify({ mode: 'login', email: 'ghost@example.com', password: 'whatever' }));
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error.message).toBe('Invalid email or password.');
  });

  it('rejects an unsupported verb (405)', async () => {
    const res = await GET();
    expect(res.status).toBe(405);
  });

  it('blocks a cross-site request (CSRF, 403)', async () => {
    const res = await POST(
      new Request('http://localhost/api/identify', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' },
        body: JSON.stringify({ mode: 'login', ...creds }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it('rejects an oversized body (413)', async () => {
    const res = await POST(
      identify({ mode: 'signup', displayName: 'x'.repeat(20000), email: 'a@b.com', password: 'longenough1' }),
    );
    expect(res.status).toBe(413);
  });
});
