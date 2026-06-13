import { AnalyzeRequestSchema } from '@/lib/domain/schemas';
import { runAnalysis } from '@/lib/domain/analyze-service';
import { createEntry } from '@/lib/server/repository';
import { notify } from '@/lib/server/notify';
import { appCache } from '@/lib/server/cache';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, HttpError, readJsonBody } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import {
  badRequest,
  disallow,
  fail,
  ok,
  serverError,
  tooManyRequests,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';
export const maxDuration = 15; // > AI 8s timeout, hard ceiling on the function

export async function POST(req: Request) {
  try {
    assertSameOrigin(req); // CSRF (403)
    const identity = requireIdentity(req); // 401 if not introduced

    // Structural validation FIRST, so a throttled user still gets correct errors.
    const body = await readJsonBody(req); // size cap 413, malformed 400
    const parsed = AnalyzeRequestSchema.safeParse(body); // strict 400
    if (!parsed.success) {
      return badRequest('Please provide a valid journal entry.');
    }

    // Rate limit guards only the expensive engine work.
    const rate = checkRateLimit('analyze', identity.studentId);
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const outcome = await runAnalysis(parsed.data);
    const entry = createEntry({
      request: parsed.data,
      studentId: identity.studentId,
      studentEmail: identity.email,
      engine: outcome.engine,
      analysis: outcome.analysis,
    });

    appCache.invalidateAll();

    // DURABLE (synchronous) notifications — cannot be lost on instance freeze.
    if (entry.analysis.crisisFlag) {
      notify({
        kind: 'urgent-checkin',
        message: 'Urgent check-in: crisis signals detected. Helpline resources surfaced.',
        entryId: entry.id,
        studentId: identity.studentId,
      });
    } else if (
      entry.analysis.riskLevel === 'high' ||
      entry.analysis.riskLevel === 'urgent'
    ) {
      notify({
        kind: 'high-risk',
        message: `High-risk wellness entry logged (${entry.analysis.stressCategory}).`,
        entryId: entry.id,
        studentId: identity.studentId,
      });
    }

    return ok({ entry, crisis: outcome.crisis });
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/analyze] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
