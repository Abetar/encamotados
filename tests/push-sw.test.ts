import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';
it('el SW muestra prueba genérica sin cookies/API y descarta pruebas vencidas', async () => {
 const handlers: Record<string, (event: unknown) => void> = {}, showNotification = vi.fn().mockResolvedValue(undefined), fetch = vi.fn();
 const self = { addEventListener: (name: string, fn: (event: unknown) => void) => { handlers[name] = fn; }, registration: { showNotification } };
 runInNewContext(readFileSync('public/sw.js', 'utf8'), { self, fetch, Date, URL });
 async function push(data: unknown) { let pending: Promise<unknown> = Promise.resolve(); handlers.push({ data: { json: () => data }, waitUntil: (p: Promise<unknown>) => { pending = p; } }); await pending; }
 await push({ type: 'PUSH_TEST', expiresAt: Date.now() + 60_000 });
 expect(showNotification).toHaveBeenCalledTimes(1); expect(fetch).not.toHaveBeenCalled();
 expect(showNotification.mock.calls[0][0]).toBe('Encamotados · prueba');
 await push({ type: 'PUSH_TEST', expiresAt: Date.now() - 1000 }); expect(showNotification).toHaveBeenCalledTimes(1);
});
