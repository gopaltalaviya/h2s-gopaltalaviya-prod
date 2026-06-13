import { ChatRequestSchema } from '@/lib/domain/schemas';
import { handleChat } from '@/lib/server/chat-service';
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
export const maxDuration = 15;

/** Conversational wellness companion (identity-scoped, crisis-safe). */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const identity = requireIdentity(req);

    const body = await readJsonBody(req);
    const parsed = ChatRequestSchema.safeParse(body);
    if (!parsed.success) return badRequest('Please type a message.');

    const rate = checkRateLimit('chat', identity.studentId);
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const reply = await handleChat(identity, parsed.data);
    return ok(reply);
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/chat] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
