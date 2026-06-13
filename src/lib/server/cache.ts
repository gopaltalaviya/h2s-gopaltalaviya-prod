/**
 * Tiny TTL in-memory cache for hot reads (analytics, list pages). Reduces DB
 * pressure under traffic spikes. Every write path calls `invalidateAll()` so
 * the cache can never surface stale data after a mutation.
 */

interface Entry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache {
  private readonly store = new Map<string, Entry<unknown>>();
  private readonly now: () => number;

  constructor(now: () => number = () => Date.now()) {
    this.now = now;
  }

  get<T>(key: string): T | undefined {
    const hit = this.store.get(key);
    if (!hit) return undefined;
    if (hit.expiresAt <= this.now()) {
      this.store.delete(key);
      return undefined;
    }
    return hit.value as T;
  }

  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: this.now() + ttlMs });
  }

  /**
   * Returns the cached value or computes + stores it. Compute failures are
   * NOT cached (so a transient error never poisons the cache).
   */
  getOrCompute<T>(key: string, ttlMs: number, compute: () => T): T {
    const cached = this.get<T>(key);
    if (cached !== undefined) return cached;
    const value = compute();
    this.set(key, value, ttlMs);
    return value;
  }

  invalidateAll(): void {
    this.store.clear();
  }
}

export const appCache = new TtlCache();
