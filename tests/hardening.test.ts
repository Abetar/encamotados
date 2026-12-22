import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { browserSecurityHeaders, contentSecurityPolicy } from '../src/lib/security-policy';
import { securityEventCode, authLogger } from '../src/lib/security-log';
import { proxy } from '../src/proxy';
vi.mock('../src/lib/db', () => ({ db: {} }));
vi.mock('../src/lib/auth', () => ({ getSession: vi.fn() }));
import { readBody } from '../src/lib/http';
afterEach(() => vi.restoreAllMocks());
describe('hardening del navegador y privacidad', () => {
  it('mantiene micrófono propio y restringe recursos, frames y objetos', () => {
    const headers = Object.fromEntries(browserSecurityHeaders(true).map(row => [row.key,row.value]));
    expect(headers['Permissions-Policy']).toContain('microphone=(self)');
    expect(headers['Strict-Transport-Security']).toBe('max-age=31536000');
    for (const directive of ["object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'", "worker-src 'self'", "img-src 'self' data: blob:"]) expect(headers['Content-Security-Policy']).toContain(directive);
    expect(headers['Content-Security-Policy']).not.toContain('unsafe-eval');
    expect(browserSecurityHeaders(false).some(row => row.key === 'Strict-Transport-Security')).toBe(false);
  });
  it('genera nonce por petición privada e inyecta la misma política al render', () => {
    const response = proxy(new NextRequest('https://example.com/app', { headers: { 'x-nonce': 'untrusted' } }));
    const csp = response.headers.get('Content-Security-Policy')!;
    expect(csp).toMatch(/nonce-[A-Za-z0-9+/]{24}/); expect(csp).not.toContain('untrusted');
    expect(csp).toBe(response.headers.get('x-middleware-request-content-security-policy'));
    expect(csp).not.toBe(proxy(new NextRequest('https://example.com/app')).headers.get('Content-Security-Policy'));
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(contentSecurityPolicy(true, 'example').split(';')[1]).not.toContain('unsafe-inline');
  });
  it('omite metadata de errores y códigos que contienen información privada', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    authLogger.error('OAUTH_CALLBACK_ERROR'); authLogger.error('token=private');
    expect(log.mock.calls).toEqual([['auth_error','OAUTH_CALLBACK_ERROR'],['auth_error','UNCLASSIFIED']]);
    expect(securityEventCode('A'.repeat(81))).toBe('UNCLASSIFIED');
  });
});
describe('cuerpos JSON acotados', () => {
  const request = (body: BodyInit, headers: Record<string,string> = {}) => new Request('http://localhost/api/tasks', { method:'POST',body,headers:{'content-type':'application/json',...headers} });
  it('acepta JSON con charset y rechaza tipos parecidos o compresión inesperada', async () => {
    await expect(readBody(request('{"title":"Hola"}',{'content-type':'application/json; charset=utf-8'}))).resolves.toEqual({title:'Hola'});
    for (const headers of ([{'content-type':'application/jsonp'},{'content-encoding':'gzip'},{'content-length':'20001'},{'content-length':'invalid'}] as Array<Record<string,string>>)) await expect(readBody(request('{}',headers))).rejects.toThrow('INVALID_BODY');
  });
  it('rechaza exceso real sin Content-Length, JSON roto y UTF-8 inválido', async () => {
    for (const body of ['x'.repeat(20001),'{',new Uint8Array([0x22,0xc3,0x28,0x22])]) await expect(readBody(request(body))).rejects.toThrow('INVALID_BODY');
  });
});
