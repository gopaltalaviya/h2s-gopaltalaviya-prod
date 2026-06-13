import { FeedbackRequestSchema } from '@/lib/domain/schemas';
import { createFeedback, getEntry } from '@/lib/server/repository';
import { notify } from '@/lib/server/notify';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, HttpError, readJsonBody } from '@/lib/server/http';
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

/** Reviews / Feedback pipeline: a student rates how helpful the support was. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const identity = requireIdentity(req);

    const body = await readJsonBody(req);
    const parsed = FeedbackRequestSchema.safeParse(body);
    if (!parsed.success) return badRequest('Invalid feedback payload.');

    // Referential + ownership integrity: feedback must target the student's OWN entry.
    if (!getEntry(parsed.data.entryId, identity.studentId)) {
      return notFound('Entry not found.');
    }

    const rate = checkRateLimit('feedback', identity.studentId);
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const feedback = createFeedback(parsed.data);

    notify({
      kind: 'feedback-received',
      message: `Feedback received (rating ${feedback.rating}/5, helpful: ${feedback.helpful}).`,
      entryId: feedback.entryId,
      studentId: identity.studentId,
    });

    return ok({ feedback });
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/feedback] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
