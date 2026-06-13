import { listNotifications } from '@/lib/server/repository';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { ok } from '@/lib/server/api-response';

export const runtime = 'nodejs';

export const GET = apiHandler(async (req: Request) => {
  const identity = requireIdentity(req);
  return ok({ notifications: listNotifications(identity.studentId, 50) });
});

export const { POST, PUT, PATCH, DELETE } = methodGuards(['GET']);
