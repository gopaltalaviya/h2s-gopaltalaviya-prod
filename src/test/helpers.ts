import { IDENTITY_COOKIE, signIdentity } from '@/lib/server/identity';
import type { Identity } from '@/lib/domain/schemas';

export const STUDENT_A: Identity = {
  studentId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  displayName: 'Student A',
  email: 'a@example.com',
};

export const STUDENT_B: Identity = {
  studentId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  displayName: 'Student B',
  email: 'b@example.com',
};

/** Builds a signed identity Cookie header value for API route tests. */
export function cookieFor(identity: Identity): string {
  return `${IDENTITY_COOKIE}=${encodeURIComponent(signIdentity(identity))}`;
}
