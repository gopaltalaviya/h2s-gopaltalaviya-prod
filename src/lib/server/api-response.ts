import { NextResponse } from 'next/server';

/**
 * The ONE standardized JSON envelope used by every endpoint.
 *   success → { ok: true, data }
 *   failure → { ok: false, error: { code, message } }
 *
 * Error messages are always GENERIC and safe — we never leak stack traces,
 * DB errors, or the AI provider's errors to the client.
 */

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): NextResponse {
  return NextResponse.json(
    { ok: false, error: { code, message } },
    { status, headers },
  );
}

export const badRequest = (message = 'Invalid request.') =>
  fail(400, 'bad_request', message);

export const unauthorized = (message = 'Please introduce yourself first.') =>
  fail(401, 'unauthorized', message);

export const forbidden = (message = 'Request blocked.') =>
  fail(403, 'forbidden', message);

export const notFound = (message = 'Not found.') =>
  fail(404, 'not_found', message);

export const methodNotAllowed = (allow: string[]) =>
  fail(405, 'method_not_allowed', 'Method not allowed.', {
    Allow: allow.join(', '),
  });

export const payloadTooLarge = (message = 'Request body too large.') =>
  fail(413, 'payload_too_large', message);

export const tooManyRequests = (retryAfterSec: number) =>
  fail(429, 'rate_limited', 'Too many requests. Please slow down.', {
    'Retry-After': String(retryAfterSec),
  });

export const serverError = (message = 'Something went wrong. Please try again.') =>
  fail(500, 'server_error', message);

/** Build an explicit 405 handler for disallowed verbs (sets Allow header). */
export const disallow = (allow: string[]) => (): NextResponse =>
  methodNotAllowed(allow);
