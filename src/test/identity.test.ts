import { describe, expect, it } from 'vitest';
import {
  buildIdentityCookie,
  getIdentity,
  signIdentity,
  verifyIdentityToken,
} from '@/lib/server/identity';
import type { Identity } from '@/lib/domain/schemas';

const identity: Identity = {
  studentId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  displayName: 'Aarav',
  email: 'aarav@example.com',
};

describe('identity cookie signing', () => {
  it('round-trips a signed identity', () => {
    expect(verifyIdentityToken(signIdentity(identity))).toEqual(identity);
  });

  it('rejects a tampered token', () => {
    const token = signIdentity(identity);
    const tampered = token.slice(0, -2) + (token.endsWith('aa') ? 'bb' : 'aa');
    expect(verifyIdentityToken(tampered)).toBeNull();
  });

  it('rejects a forged payload with no/invalid signature', () => {
    const forged = Buffer.from(JSON.stringify(identity)).toString('base64url') + '.deadbeef';
    expect(verifyIdentityToken(forged)).toBeNull();
  });

  it('reads identity from a request cookie', () => {
    const cookie = buildIdentityCookie(identity).split(';')[0]!;
    const req = new Request('http://localhost/api/me', {
      headers: { cookie },
    });
    expect(getIdentity(req)).toEqual(identity);
  });

  it('returns null when no cookie is present', () => {
    expect(getIdentity(new Request('http://localhost/api/me'))).toBeNull();
  });
});
