import { IdentifyRequestSchema, type Identity } from '@/lib/domain/schemas';
import { createStudent, emailExists, findStudentForAuth } from '@/lib/server/repository';
import { hashPassword, verifyPassword } from '@/lib/server/password';
import { buildIdentityCookie } from '@/lib/server/identity';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { assertSameOrigin, getClientIp, readJsonBody } from '@/lib/server/http';
import { apiHandler, methodGuards } from '@/lib/server/route';
import {
  badRequest,
  conflict,
  ok,
  tooManyRequests,
  unauthorized,
} from '@/lib/server/api-response';

export const runtime = 'nodejs';

/**
 * Sign up (create a password-protected account) or log in (verify credentials).
 * Passwords are scrypt-hashed; verification is constant-time; the login error is
 * generic to avoid email enumeration; the endpoint is rate-limited per IP.
 */
export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req);

  const rate = await checkRateLimit('identify', getClientIp(req));
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSec);

  const body = await readJsonBody(req);
  const parsed = IdentifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest('Please provide valid sign-up or log-in details.');
  }

  let identity: Identity;

  if (parsed.data.mode === 'signup') {
    if (emailExists(parsed.data.email)) {
      return conflict('An account with that email already exists. Please log in.');
    }
    identity = createStudent(
      parsed.data.displayName,
      parsed.data.email,
      hashPassword(parsed.data.password),
    );
  } else {
    const found = findStudentForAuth(parsed.data.email);
    // Same generic error whether the email is unknown or the password is wrong.
    if (!found || !verifyPassword(parsed.data.password, found.passwordHash)) {
      return unauthorized('Invalid email or password.');
    }
    identity = {
      studentId: found.studentId,
      displayName: found.displayName,
      email: found.email,
    };
  }

  const res = ok({ identity });
  res.headers.set('Set-Cookie', buildIdentityCookie(identity));
  return res;
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
