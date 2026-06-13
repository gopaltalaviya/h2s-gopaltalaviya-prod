import { type NextResponse } from 'next/server';
import { HttpError } from './http';
import { fail, methodNotAllowed, serverError } from './api-response';
import { logger } from '../shared/logger';

/**
 * Route helpers that remove repeated boilerplate from every API route:
 *   - `apiHandler` centralises the try/catch → standard error-envelope mapping
 *     (HttpError → its status; anything else → generic 500, logged server-side
 *     only). Handlers just throw `HttpError` from the guards and return success.
 *   - `methodGuards` generates the 405 handlers for unsupported verbs in one
 *     line (with a correct `Allow` header) instead of four repeated exports.
 */

type Verb = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type Result = Response | Promise<Response>;

// Overloads: non-dynamic routes get a 1-arg handler; dynamic routes keep a
// typed `ctx` (required) so Next's generated route types are satisfied.
export function apiHandler(fn: (req: Request) => Result): (req: Request) => Promise<Response>;
export function apiHandler<C>(
  fn: (req: Request, ctx: C) => Result,
): (req: Request, ctx: C) => Promise<Response>;
export function apiHandler(
  fn: (req: Request, ctx?: unknown) => Result,
) {
  return async (req: Request, ctx?: unknown): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      if (error instanceof HttpError) {
        return fail(error.status, error.code, error.message);
      }
      // Generic message only — never leak internals to the client.
      logger.error('api', 'unhandled error', error);
      return serverError();
    }
  };
}

export function methodGuards(allowed: Verb[]): Record<Verb, () => NextResponse> {
  const guard = () => methodNotAllowed(allowed);
  return { GET: guard, POST: guard, PUT: guard, PATCH: guard, DELETE: guard };
}
