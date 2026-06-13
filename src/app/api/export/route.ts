import { exportStudentData } from '@/lib/server/repository';
import { requireIdentity } from '@/lib/server/identity';
import { apiHandler, methodGuards } from '@/lib/server/route';

export const runtime = 'nodejs';

/** Right-to-access: download all of the current student's data as JSON. */
export const GET = apiHandler(async (req: Request) => {
  const identity = requireIdentity(req);
  const data = exportStudentData(identity.studentId);
  return new Response(JSON.stringify({ ok: true, data }, null, 2), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      'content-disposition': 'attachment; filename="mindguard-export.json"',
    },
  });
});

export const { POST, PUT, PATCH, DELETE } = methodGuards(['GET']);
