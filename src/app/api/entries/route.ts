import { EntriesQuerySchema } from '@/lib/domain/schemas';
import { computeAnalyticsScoped, listEntries } from '@/lib/server/repository';
import { appCache } from '@/lib/server/cache';
import { HttpError } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import {
  badRequest,
  disallow,
  fail,
  ok,
  serverError,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';

const ANALYTICS_TTL_MS = 5000;

export async function GET(req: Request) {
  try {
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
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/entries] unexpected error', error);
    return serverError();
  }
}

export const POST = disallow(['GET']);
export const PUT = disallow(['GET']);
export const PATCH = disallow(['GET']);
export const DELETE = disallow(['GET']);
