import { getIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { ok } from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Returns the current identity (or null) so the client knows whether to onboard. */
export const GET = apiHandler(async (req: Request) => {
  return ok({ identity: getIdentity(req) });
});

export const { POST, PUT, PATCH, DELETE } = methodGuards(['GET']);
