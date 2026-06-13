import { createHmac, timingSafeEqual } from 'node:crypto';
import { IdentitySchema, type Identity } from '../domain/schemas';
import { HttpError } from './http';

/**
 * @fileoverview Session identity via a SIGNED, httpOnly cookie (HMAC), issued
 * after email+password authentication — the basis for per-student data scoping.
 *
 * The cookie carries only the verified identity (never the password).
 *
 * The cookie value is `base64url(payload).base64url(hmac)`. The HMAC (keyed by
 * SESSION_SECRET) makes the cookie tamper-evident: a client cannot forge a
 * different studentId. httpOnly + SameSite=Lax also harden against XSS theft
 * and CSRF. This is what scopes every student to their OWN data (C1 fix).
 */

export const IDENTITY_COOKIE = 'mg_student';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days

function secret(): string {
  return process.env.SESSION_SECRET?.trim() || 'mindguard-dev-secret-change-me';
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function signIdentity(identity: Identity): string {
  const payload = b64url(JSON.stringify(identity));
  return `${payload}.${sign(payload)}`;
}

export function verifyIdentityToken(token: string | undefined): Identity | null {
  if (!token) return null;
  const [payload, mac] = token.split('.');
  if (!payload || !mac) return null;

  const expected = sign(payload);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const parsed = IdentitySchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get('cookie');
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

/** Returns the verified identity from the request cookie, or null. */
export function getIdentity(req: Request): Identity | null {
  return verifyIdentityToken(readCookie(req, IDENTITY_COOKIE));
}

/** Returns the identity or throws a generic 401 (used to gate mutations/reads). */
export function requireIdentity(req: Request): Identity {
  const identity = getIdentity(req);
  if (!identity) {
    throw new HttpError(401, 'unauthorized', 'Please introduce yourself first.');
  }
  return identity;
}

/** Builds the Set-Cookie header value for an identity. */
export function buildIdentityCookie(identity: Identity): string {
  const value = encodeURIComponent(signIdentity(identity));
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${IDENTITY_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}${secure}`;
}

/** Builds a Set-Cookie header value that immediately clears the identity. */
export function clearIdentityCookie(): string {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${IDENTITY_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
