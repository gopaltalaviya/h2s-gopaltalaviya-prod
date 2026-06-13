import { IdentifyRequestSchema } from '@/lib/domain/schemas';
import { upsertStudent } from '@/lib/server/repository';
import { buildIdentityCookie } from '@/lib/server/identity';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, getClientIp, HttpError, readJsonBody } from '@/lib/server/http';
import {
  badRequest,
  disallow,
  fail,
  ok,
  serverError,
  tooManyRequests,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Establish a lightweight, password-free identity and set the signed cookie. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);

    const rate = checkRateLimit('identify', getClientIp(req));
    if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

    const body = await readJsonBody(req);
    const parsed = IdentifyRequestSchema.safeParse(body);
    if (!parsed.success) return badRequest('Please provide a name and a valid email.');

    const identity = upsertStudent(parsed.data.displayName, parsed.data.email);

    const res = ok({ identity });
    res.headers.set('Set-Cookie', buildIdentityCookie(identity));
    return res;
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/identify] unexpected error', error);
    return serverError();
  }
}

export const GET = disallow(['POST']);
export const PUT = disallow(['POST']);
export const PATCH = disallow(['POST']);
export const DELETE = disallow(['POST']);
