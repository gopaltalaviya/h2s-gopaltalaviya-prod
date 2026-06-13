import { FeedbackRequestSchema } from '@/lib/domain/schemas';
import { createFeedback, getEntry } from '@/lib/server/repository';
import { notify } from '@/lib/server/notify';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, readJsonBody } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { badRequest, notFound, ok, tooManyRequests } from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Reviews / Feedback pipeline: a student rates how helpful the support was. */
export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req);
  const identity = requireIdentity(req);

  const body = await readJsonBody(req);
  const parsed = FeedbackRequestSchema.safeParse(body);
  if (!parsed.success) return badRequest('Invalid feedback payload.');

  // Referential + ownership integrity: feedback must target the student's OWN entry.
  if (!getEntry(parsed.data.entryId, identity.studentId)) {
    return notFound('Entry not found.');
  }

  const rate = await checkRateLimit('feedback', identity.studentId);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

  const feedback = createFeedback(parsed.data);

  notify({
    kind: 'feedback-received',
    message: `Feedback received (rating ${feedback.rating}/5, helpful: ${feedback.helpful}).`,
    entryId: feedback.entryId,
    studentId: identity.studentId,
  });

  return ok({ feedback });
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
