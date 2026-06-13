import { ReanalyzeRequestSchema } from '@/lib/domain/schemas';
import { runAnalysis } from '@/lib/domain/analyze-service';
import { getEntry, updateEntryAnalysis } from '@/lib/server/repository';
import { notify } from '@/lib/server/notify';
import { appCache } from '@/lib/server/cache';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, HttpError } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import {
  badRequest,
  disallow,
  fail,
  notFound,
  ok,
  serverError,
  tooManyRequests,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const identity = requireIdentity(req);

    const { id } = await ctx.params;
    const parsed = ReanalyzeRequestSchema.safeParse({ id });
    if (!parsed.success) return badRequest('Invalid entry id.');

    const existing = getEntry(parsed.data.id, identity.studentId); // scoped
    if (!existing) return notFound('Entry not found.');

    const rate = checkRateLimit('reanalyze', identity.studentId);
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const outcome = await runAnalysis({
      journalBody: existing.journalBody,
      moodRating: existing.moodRating,
      examType: existing.examType ?? undefined,
      sleepHours: existing.sleepHours ?? undefined,
      studyHours: existing.studyHours ?? undefined,
    });

    const updated = updateEntryAnalysis(
      parsed.data.id,
      identity.studentId,
      outcome.engine,
      outcome.analysis,
    );
    if (!updated) return notFound('Entry not found.');

    appCache.invalidateAll();

    if (updated.analysis.crisisFlag) {
      notify({
        kind: 'urgent-checkin',
        message: 'Urgent check-in: crisis signals detected on re-analysis.',
        entryId: updated.id,
        studentId: identity.studentId,
      });
    }

    return ok({ entry: updated, crisis: outcome.crisis });
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/reanalyze] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
