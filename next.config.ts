import type { NextConfig } from 'next';

/**
 * Static security headers applied to every response.
 * The dynamic, nonce-based Content-Security-Policy is set in `middleware.ts`
 * (a nonce cannot be computed at build time).
 */
const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(self), geolocation=(), browsing-topics=()',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Never advertise the framework.
  poweredByHeader: false,
  // better-sqlite3 is a native module — keep it out of the bundler.
  serverExternalPackages: ['better-sqlite3'],
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
