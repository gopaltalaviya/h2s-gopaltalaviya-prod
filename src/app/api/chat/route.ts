import { ChatRequestSchema } from '@/lib/domain/schemas';
import { handleChat } from '@/lib/server/chat-service';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, readJsonBody } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { badRequest, ok, tooManyRequests } from '@/lib/server/api-response';

export const runtime = 'nodejs';
export const maxDuration = 15;

/** Conversational wellness companion (identity-scoped, crisis-safe). */
export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req);
  const identity = requireIdentity(req);

  const body = await readJsonBody(req);
  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) return badRequest('Please type a message.');

  const rate = await checkRateLimit('chat', identity.studentId);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

  const reply = await handleChat(identity, parsed.data);
  return ok(reply);
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
