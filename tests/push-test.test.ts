import { beforeEach, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ authorize: vi.fn(), body: vi.fn(), find: vi.fn(), quota: vi.fn(), remove: vi.fn(), config: vi.fn(), send: vi.fn() }));
vi.mock('../src/lib/http', () => ({ authorizeMutation: m.authorize, readBody: m.body }));
vi.mock('../src/lib/db', () => ({ db: { pushSubscription: { findFirst: m.find, deleteMany: m.remove }, $queryRaw: m.quota } }));
vi.mock('../src/lib/push-server', () => ({ pushConfiguration: m.config, sendWebPush: m.send }));
import { POST } from '../src/app/api/push/test/route';
const request = () => new Request('https://app.test/api/push/test', { method: 'POST' });
beforeEach(() => { vi.resetAllMocks(); m.authorize.mockResolvedValue({ userId: 'owner' }); m.body.mockResolvedValue({ subscriptionId: 'device' }); m.find.mockResolvedValue({ id: 'device', endpoint: 'https://fcm.googleapis.com/private', p256dh: 'key', auth: 'secret' }); m.quota.mockResolvedValue([{ hits: 1 }]); m.config.mockReturnValue({}); m.send.mockResolvedValue({}); });
it('solo envía prueba genérica al dispositivo propio sin depender del scheduler', async () => {
 const result = await POST(request()); expect(result.status).toBe(200);
 expect(m.find).toHaveBeenCalledWith({ where: { id: 'device', ownerId: 'owner' } });
 expect(m.send.mock.calls[0][1]).toMatchObject({ type: 'PUSH_TEST' }); expect(m.send.mock.calls[0][3]).toBe(60);
 expect(m.send.mock.calls[0][2]).toMatch(/^[a-f0-9]{32}$/);
 expect(JSON.stringify(await result.json())).not.toContain('secret');
});
it('no envía sin sesión ni ante origen rechazado', async () => { m.authorize.mockResolvedValue({ error: new Response(null, { status: 403 }) }); expect((await POST(request())).status).toBe(403); expect(m.find).not.toHaveBeenCalled(); });
it('no permite dispositivos ajenos o vencidos', async () => { m.find.mockResolvedValue(null); expect((await POST(request())).status).toBe(404); expect(m.send).not.toHaveBeenCalled(); });
it('requiere claves válidas configuradas', async () => { m.config.mockReturnValue(null); expect((await POST(request())).status).toBe(503); expect(m.send).not.toHaveBeenCalled(); });
it('limita pruebas a una por minuto por cuenta', async () => { m.quota.mockResolvedValue([{ hits: 2 }]); expect((await POST(request())).status).toBe(429); expect(m.send).not.toHaveBeenCalled(); });
it('revoca solo suscripción propia rechazada por expirada', async () => { m.send.mockRejectedValue({ statusCode: 410 }); expect((await POST(request())).status).toBe(410); expect(m.remove).toHaveBeenCalledWith({ where: { id: 'device', ownerId: 'owner' } }); });
it('explica rechazo VAPID sin filtrar error del proveedor', async () => { m.send.mockRejectedValue({ statusCode: 403, message: 'SECRET_PROVIDER' }); const result = await POST(request()); expect(result.status).toBe(502); const body = await result.json(); expect(body.error).toContain('claves'); expect(JSON.stringify(body)).not.toContain('SECRET_PROVIDER'); });

it.each(['BadWebPushTopic', 'BadJwtToken', 'VapidPkHashMismatch'])('explica rechazo Apple %s sin exponer payload', async reason => {
 m.send.mockRejectedValue({ statusCode: 400, body: JSON.stringify({ reason, secret: 'PRIVATE' }) });
 const result = await POST(request()); const body = await result.json(); expect(result.status).toBe(502); expect(body.code).toBe(reason); expect(JSON.stringify(body)).not.toContain('PRIVATE');
});
it('descarta texto arbitrario del proveedor', async () => {
 m.send.mockRejectedValue({ statusCode: 400, body: 'PRIVATE_SUBSCRIPTION' });
 const result = await POST(request()); expect(JSON.stringify(await result.json())).not.toContain('PRIVATE_SUBSCRIPTION');
});
