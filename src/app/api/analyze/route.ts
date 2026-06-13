import { AnalyzeRequestSchema } from '@/lib/domain/schemas';
import { runAnalysis } from '@/lib/domain/analyze-service';
import { createEntry, detectDowntrend } from '@/lib/server/repository';
import { notify } from '@/lib/server/notify';
import { appCache } from '@/lib/server/cache';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, readJsonBody } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { badRequest, ok, tooManyRequests } from '@/lib/server/api-response';

export const runtime = 'nodejs';
export const maxDuration = 15; // > AI 8s timeout, hard ceiling on the function

export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req); // CSRF (403)
  const identity = requireIdentity(req); // 401 if not introduced

  // Structural validation FIRST, so a throttled user still gets correct errors.
  const body = await readJsonBody(req); // size cap 413, malformed 400
  const parsed = AnalyzeRequestSchema.safeParse(body); // strict 400
  if (!parsed.success) {
    return badRequest('Please provide a valid journal entry.');
  }

  // Rate limit guards only the expensive engine work.
  const rate = await checkRateLimit('analyze', identity.studentId);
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

  if (outcome.securityCompromiseDetected) {
    notify({
      kind: 'security',
      message: 'Prompt-injection attempt detected in a journal entry (handled safely).',
      entryId: entry.id,
      studentId: identity.studentId,
    });
  }

  // Cross-entry pattern: 3-day mood downtrend → proactive gentle intervention.
  const downtrend = detectDowntrend(identity.studentId);
  if (downtrend) {
    notify({
      kind: 'downtrend-alert',
      message:
        'Your mood has dipped a few days in a row — please be gentle with yourself; a real break or a chat with someone you trust may help.',
      entryId: entry.id,
      studentId: identity.studentId,
    });
  }

  return ok({
    entry,
    crisis: outcome.crisis,
    securityCompromiseDetected: outcome.securityCompromiseDetected,
    downtrend,
  });
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
