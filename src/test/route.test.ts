import { describe, expect, it, vi } from 'vitest';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { HttpError } from '@/lib/server/http';

describe('apiHandler', () => {
  it('passes successful responses through', async () => {
    const handler = apiHandler(async () => new Response('ok', { status: 200 }));
    const res = await handler(new Request('http://localhost/'));
    expect(res.status).toBe(200);
  });

  it('maps a thrown HttpError to its status + standard envelope', async () => {
    const handler = apiHandler(async () => {
      throw new HttpError(403, 'forbidden', 'Blocked.');
    });
    const res = await handler(new Request('http://localhost/'));
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json).toEqual({ ok: false, error: { code: 'forbidden', message: 'Blocked.' } });
  });

  it('maps an unexpected error to a generic 500 (never leaks internals)', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = apiHandler(async () => {
      throw new Error('SECRET internal db connection string');
    });
    const res = await handler(new Request('http://localhost/'));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(JSON.stringify(json)).not.toContain('SECRET');
    spy.mockRestore();
  });
});

describe('methodGuards', () => {
  it('returns 405 with an Allow header for disallowed verbs', () => {
    const guards = methodGuards(['POST']);
    const res = guards.GET();
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toContain('POST');
  });
});
