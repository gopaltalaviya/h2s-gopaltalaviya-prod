/**
 * Optional Upstash Redis backend (REST API, dependency-free via fetch).
 *
 * Activated only when UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set.
 * Provides a distributed fixed-window rate limiter so limits hold across all
 * Vercel instances. When unset, callers fall back to the in-memory limiter —
 * the zero-config, test-verified default (12-factor graceful degradation).
 */

export function upstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

async function command(cmd: (string | number)[]): Promise<unknown> {
  const url = process.env.UPSTASH_REDIS_REST_URL as string;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN as string;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw new Error(`Upstash error ${res.status}`);
  const json = (await res.json()) as { result?: unknown };
  return json.result;
}

// Atomic INCR + first-hit EXPIRE in ONE round-trip, so a crash can never leave a
// key without a TTL (which would wedge that rate-limit bucket permanently).
const FIXED_WINDOW_LUA = `
local c = redis.call('INCR', KEYS[1])
if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return {c, redis.call('TTL', KEYS[1])}
`;

/**
 * Distributed fixed-window limiter. Returns null when Redis is not configured
 * (so the caller uses the in-memory fallback). The INCR and EXPIRE are atomic.
 */
export async function redisFixedWindow(
  key: string,
  limit: number,
  windowSec: number,
): Promise<{ allowed: boolean; retryAfterSec: number } | null> {
  if (!upstashConfigured()) return null;
  const [count, ttl] = (await command([
    'EVAL',
    FIXED_WINDOW_LUA,
    1,
    key,
    windowSec,
  ])) as [number, number];
  if (count <= limit) return { allowed: true, retryAfterSec: 0 };
  return { allowed: false, retryAfterSec: Math.max(1, ttl) };
}
