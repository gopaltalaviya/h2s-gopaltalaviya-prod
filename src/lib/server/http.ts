import { LIMITS } from '../domain/schemas';

/** Typed error carrying the HTTP status the route should return. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Best-effort client IP for rate limiting (trusts the platform proxy header). */
export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

/**
 * CSRF hardening via the Fetch Metadata Resource Isolation Policy, with an
 * Origin/Host fallback for clients that don't send Fetch Metadata.
 *
 *  - If `Sec-Fetch-Site` is present: allow same-origin / same-site / none
 *    (direct navigations), block cross-site / cross-origin. This is the modern,
 *    browser-enforced standard and reliably stops cross-site POSTs.
 *  - Otherwise: if an Origin header is present it must match the Host.
 *
 * Combined with the httpOnly, SameSite=Lax identity cookie, this gives strong
 * CSRF protection without breaking same-origin fetches or non-browser clients.
 */
export function assertSameOrigin(req: Request): void {
  const site = req.headers.get('sec-fetch-site');
  if (site) {
    if (site === 'same-origin' || site === 'same-site' || site === 'none') return;
    throw new HttpError(403, 'forbidden', 'Cross-site request blocked.');
  }

  const origin = req.headers.get('origin');
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, 'forbidden', 'Invalid origin.');
  }
  const host = req.headers.get('host');
  if (host && originHost !== host) {
    throw new HttpError(403, 'forbidden', 'Cross-origin request blocked.');
  }
}

/**
 * Reads + size-caps the JSON body. Enforces the cap both via Content-Length
 * (fast reject) and the actual decoded byte length (authoritative).
 * Throws HttpError(413) when oversized, HttpError(400) on malformed JSON.
 */
export async function readJsonBody(
  req: Request,
  maxBytes: number = LIMITS.maxBodyBytes,
): Promise<unknown> {
  const declared = req.headers.get('content-length');
  if (declared && Number(declared) > maxBytes) {
    throw new HttpError(413, 'payload_too_large', 'Request body too large.');
  }

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > maxBytes) {
    throw new HttpError(413, 'payload_too_large', 'Request body too large.');
  }

  if (raw.trim() === '') return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'bad_request', 'Malformed JSON body.');
  }
}
