/**
 * In-memory per-key token-bucket rate limiter with HUMANE, PER-ACTION budgets.
 *
 * v1 used a single capacity-5 / ~1-token-per-20s bucket shared across all
 * mutations, which locked out normal journaling (a real UX defect for an
 * "always-available" companion). v2 uses generous, separate budgets per action,
 * keyed by studentId when known (else IP), so writing a few entries + chatting +
 * leaving feedback never trips the limit, while bursts/abuse still do.
 *
 * For multi-instance correctness on Vercel, point these at a shared store
 * (e.g. Upstash) — documented in the README. In-memory is the zero-setup default.
 */

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly retryAfterSec: number;
}

interface Bucket {
  tokens: number;
  updatedAt: number;
}

export interface RateLimiterOptions {
  capacity: number;
  refillPerSec: number;
  now?: () => number;
}

export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  private readonly capacity: number;
  private readonly refillPerSec: number;
  private readonly now: () => number;

  constructor(opts: RateLimiterOptions) {
    this.capacity = opts.capacity;
    this.refillPerSec = opts.refillPerSec;
    this.now = opts.now ?? (() => Date.now());
  }

  check(key: string): RateLimitResult {
    const current = this.now();
    const bucket = this.buckets.get(key) ?? {
      tokens: this.capacity,
      updatedAt: current,
    };

    const elapsedSec = Math.max(0, (current - bucket.updatedAt) / 1000);
    bucket.tokens = Math.min(
      this.capacity,
      bucket.tokens + elapsedSec * this.refillPerSec,
    );
    bucket.updatedAt = current;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      this.buckets.set(key, bucket);
      return { allowed: true, retryAfterSec: 0 };
    }

    this.buckets.set(key, bucket);
    const needed = 1 - bucket.tokens;
    const retryAfterSec = Math.max(1, Math.ceil(needed / this.refillPerSec));
    return { allowed: false, retryAfterSec };
  }

  reset(): void {
    this.buckets.clear();
  }
}

export type RateAction =
  | 'analyze'
  | 'chat'
  | 'feedback'
  | 'reanalyze'
  | 'identify'
  | 'demo';

const FIFTEEN_MIN = 15 * 60;

// Humane budgets: (capacity = burst) and (refillPerSec = sustained rate).
const LIMITERS: Record<RateAction, RateLimiter> = {
  analyze: new RateLimiter({ capacity: 6, refillPerSec: 20 / FIFTEEN_MIN }),
  chat: new RateLimiter({ capacity: 8, refillPerSec: 30 / FIFTEEN_MIN }),
  feedback: new RateLimiter({ capacity: 4, refillPerSec: 10 / FIFTEEN_MIN }),
  reanalyze: new RateLimiter({ capacity: 4, refillPerSec: 10 / FIFTEEN_MIN }),
  identify: new RateLimiter({ capacity: 5, refillPerSec: 10 / FIFTEEN_MIN }),
  demo: new RateLimiter({ capacity: 3, refillPerSec: 5 / FIFTEEN_MIN }),
};

/** Enforce the per-action limit for a given key (studentId or IP). */
export function checkRateLimit(action: RateAction, key: string): RateLimitResult {
  return LIMITERS[action].check(`${action}:${key}`);
}

/** Test seam: clear all per-action buckets. */
export function resetRateLimiters(): void {
  for (const limiter of Object.values(LIMITERS)) limiter.reset();
}
