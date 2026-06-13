import { seedForStudent } from '@/lib/server/seed';
import { appCache } from '@/lib/server/cache';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { ok, tooManyRequests } from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Loads sample journal entries INTO the current student's account (demo aid). */
export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req);
  const identity = requireIdentity(req);

  const rate = await checkRateLimit('demo', identity.studentId);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

  const count = seedForStudent(identity.studentId, identity.email);
  appCache.invalidateAll();
  return ok({ count });
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
