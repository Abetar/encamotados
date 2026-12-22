import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { contentSecurityPolicy } from './lib/security-policy';
// These pages already use force-dynamic. Public static pages retain a baseline
// CSP; giving them per-request nonces would require changing their rendering.
export function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString('base64');
  const csp = contentSecurityPolicy(process.env.NODE_ENV === 'production', nonce);
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce); headers.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  return response;
}
export const config = { matcher: ['/app/:path*', '/acceso'] };
