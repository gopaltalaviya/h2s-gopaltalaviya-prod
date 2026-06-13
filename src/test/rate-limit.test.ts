import { describe, expect, it } from 'vitest';
import { RateLimiter } from '@/lib/server/rate-limit';

describe('RateLimiter', () => {
  it('allows up to capacity then blocks with a Retry-After', () => {
    const now = 0;
    const limiter = new RateLimiter({
      capacity: 2,
      refillPerSec: 1,
      now: () => now,
    });

    expect(limiter.check('ip').allowed).toBe(true);
    expect(limiter.check('ip').allowed).toBe(true);
    const blocked = limiter.check('ip');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it('refills over time', () => {
    let now = 0;
    const limiter = new RateLimiter({
      capacity: 1,
      refillPerSec: 1,
      now: () => now,
    });

    expect(limiter.check('ip').allowed).toBe(true);
    expect(limiter.check('ip').allowed).toBe(false);
    now = 2000; // 2 seconds later
    expect(limiter.check('ip').allowed).toBe(true);
  });

  it('isolates buckets per key', () => {
    const now = 0;
    const limiter = new RateLimiter({
      capacity: 1,
      refillPerSec: 1,
      now: () => now,
    });
    expect(limiter.check('a').allowed).toBe(true);
    expect(limiter.check('b').allowed).toBe(true);
    expect(limiter.check('a').allowed).toBe(false);
  });
});
