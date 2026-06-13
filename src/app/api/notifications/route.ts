import { listNotifications } from '@/lib/server/repository';
import { HttpError } from '@/lib/server/http';
import { requireIdentity } from '@/lib/server/identity';
import { disallow, fail, ok, serverError } from '@/lib/server/api-response';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  try {
    const identity = requireIdentity(req);
    return ok({ notifications: listNotifications(identity.studentId, 50) });
  } catch (error) {
    if (error instanceof HttpError) {
      return fail(error.status, error.code, error.message);
    }
    console.error('[api/notifications] unexpected error', error);
    return serverError();
  }
}

export const POST = disallow(['GET']);
export const PUT = disallow(['GET']);
export const PATCH = disallow(['GET']);
export const DELETE = disallow(['GET']);
