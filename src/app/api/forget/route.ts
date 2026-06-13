import { deleteStudentData } from '@/lib/server/repository';
import { assertSameOrigin } from '@/lib/server/http';
import { clearIdentityCookie, requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';
import { ok } from '@/lib/server/api-response';

export const runtime = 'nodejs';

/** Right-to-erasure (GDPR/DPDP): delete ALL of the student's data + clear cookie. */
export const POST = apiHandler(async (req: Request) => {
  assertSameOrigin(req);
  const identity = requireIdentity(req);

  deleteStudentData(identity.studentId);

  const res = ok({ deleted: true });
  res.headers.set('Set-Cookie', clearIdentityCookie());
  return res;
});

export const { GET, PUT, PATCH, DELETE } = methodGuards(['POST']);
