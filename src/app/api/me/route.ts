import { getIdentity } from '@/lib/server/identity';
import { disallow, ok, serverError } from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Returns the current identity (or null) so the client knows whether to onboard. */
export async function GET(req: Request) {
  try {
    return ok({ identity: getIdentity(req) });
  } catch (error) {
    console.error('[api/me] unexpected error', error);
    return serverError();
  }
}

export const POST = disallow(['GET']);
export const PUT = disallow(['GET']);
export const PATCH = disallow(['GET']);
export const DELETE = disallow(['GET']);
