import type { NextConfig } from 'next';
import path from 'node:path';
import { browserSecurityHeaders, privateHeaders } from './src/lib/security-policy';
const config: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd()),
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/(.*)', headers: browserSecurityHeaders(process.env.NODE_ENV === 'production') },
      { source: '/api/:path*', headers: privateHeaders },
      { source: '/app/:path*', headers: privateHeaders },
      { source: '/acceso', headers: privateHeaders },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};
export default config;
