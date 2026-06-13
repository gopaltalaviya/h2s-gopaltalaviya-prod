import { seedForStudent } from '@/lib/server/seed';
import { appCache } from '@/lib/server/cache';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, HttpError } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import {
  disallow,
  fail,
  ok,
  serverError,
  tooManyRequests,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Loads sample journal entries INTO the current student's account (demo aid). */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const identity = requireIdentity(req);

    const rate = checkRateLimit('demo', identity.studentId);
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const count = seedForStudent(identity.studentId, identity.email);
    appCache.invalidateAll();
    return ok({ count });
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/demo-seed] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
