import { EntriesQuerySchema } from '@/lib/domain/schemas';
import { computeAnalyticsScoped, listEntries } from '@/lib/server/repository';
import { appCache } from '@/lib/server/cache';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { badRequest, ok } from '@/lib/server/api-response';

export const runtime = 'nodejs';

const ANALYTICS_TTL_MS = 5000;

export const GET = apiHandler(async (req: Request) => {
  const identity = requireIdentity(req); // scoped reads require identity (401)

  const url = new URL(req.url);
  const raw = Object.fromEntries(url.searchParams.entries());
  const parsed = EntriesQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return badRequest('Invalid query parameters.');
  }

  const page = listEntries(identity.studentId, parsed.data);

  // Analytics computed in SQL (GROUP BY), scoped to this student, cached briefly.
  const analytics = appCache.getOrCompute(
    `analytics:${identity.studentId}`,
    ANALYTICS_TTL_MS,
    () => computeAnalyticsScoped(identity.studentId),
  );

  return ok({ ...page, analytics });
});

export const { POST, PUT, PATCH, DELETE } = methodGuards(['GET']);
