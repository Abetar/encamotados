import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';
function worker() {
  const events: Record<string, (event: any) => void> = {};
  const fetch = vi.fn(), addAll = vi.fn(), showNotification = vi.fn();
  runInNewContext(readFileSync('public/sw.js', 'utf8'), { URL, Request, Response, fetch, encodeURIComponent, caches: { open: async () => ({ addAll }), match: async () => undefined }, self: { addEventListener: (name: string, callback: typeof events[string]) => events[name] = callback, location: { origin: 'https://app.example' }, registration: { showNotification } } });
  return { events, fetch, addAll, showNotification };
}
it('instala exclusivamente recursos públicos seguros', async () => { const w = worker(); let work: Promise<unknown> = Promise.resolve(); w.events.install({ waitUntil: (promise: Promise<unknown>) => work = promise }); await work; expect(w.addAll.mock.calls[0][0].every((url: string) => url === '/offline.html' || url.startsWith('/icons/'))).toBe(true); });
it('no intercepta APIs privadas para cachearlas', () => { const w = worker(), respondWith = vi.fn(); w.events.fetch({ request: new Request('https://app.example/api/tasks'), respondWith }); expect(respondWith).not.toHaveBeenCalled(); });
it('un push de sesión cerrada no muestra una notificación', async () => { const w = worker(); w.fetch.mockResolvedValue(new Response(null, { status: 404 })); let work: Promise<unknown> = Promise.resolve(); w.events.push({ data: { json: () => ({ token: 'opaque' }) }, waitUntil: (promise: Promise<unknown>) => work = promise }); await work; expect(w.showNotification).not.toHaveBeenCalled(); });
it('una navegación offline funciona aunque el SO haya desalojado la caché', async () => { const w = worker(); w.fetch.mockRejectedValue(new Error('offline')); let result: Promise<Response> | undefined; w.events.fetch({ request: Object.defineProperty(new Request('https://app.example/app'), 'mode', { value: 'navigate' }), respondWith: (promise: Promise<Response>) => result = promise }); expect((await result!).status).toBe(200); expect(await (await result!).text()).toContain('Sin conexión'); });

