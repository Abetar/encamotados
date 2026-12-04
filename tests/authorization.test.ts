import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ session: vi.fn(), query: vi.fn(), update: vi.fn(), remove: vi.fn(), create: vi.fn() }));
vi.mock('../src/lib/db', () => ({ db: { $queryRaw: mocks.query, task: { updateMany: mocks.update, deleteMany: mocks.remove, create: mocks.create } } }));
vi.mock('../src/lib/auth', () => ({ getSession: mocks.session }));
import { PATCH, DELETE } from '../src/app/api/tasks/[id]/route';
import { POST } from '../src/app/api/tasks/route';
const context = { params: Promise.resolve({ id: 'someone-elses-id' }) };
function request(method: string, body?: unknown, origin = 'http://localhost:3000') { return new Request('http://localhost:3000/api/tasks/someone-elses-id', { method, headers: { origin, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
beforeEach(() => { vi.resetAllMocks(); process.env.NEXTAUTH_URL = 'http://localhost:3000'; mocks.session.mockResolvedValue({ user: { id: 'owner-a' } }); mocks.query.mockResolvedValue([{ hits: 1 }]); });
describe('autorización de pendientes', () => {
  it('rechaza escritura sin sesión', async () => { mocks.session.mockResolvedValue(null); expect((await POST(request('POST', { title: 'x' }))).status).toBe(401); expect(mocks.create).not.toHaveBeenCalled(); });
  it('rechaza otro origen antes de acceder a la base', async () => { expect((await PATCH(request('PATCH', { status: 'DONE' }, 'https://other.example'), context)).status).toBe(403); expect(mocks.query).not.toHaveBeenCalled(); });
  it('limita escritura entre instancias mediante cuota persistente', async () => { mocks.query.mockResolvedValue([{ hits: 61 }]); expect((await POST(request('POST', { title: 'x' }))).status).toBe(429); expect(mocks.create).not.toHaveBeenCalled(); });
  it('un identificador ajeno no permite actualizar', async () => { mocks.update.mockResolvedValue({ count: 0 }); expect((await PATCH(request('PATCH', { status: 'DONE' }), context)).status).toBe(404); expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'someone-elses-id', ownerId: 'owner-a' }, data: { status: 'DONE', completedAt: expect.any(Date) } })); });
  it('un identificador ajeno no permite eliminar', async () => { mocks.remove.mockResolvedValue({ count: 0 }); expect((await DELETE(request('DELETE'), context)).status).toBe(404); expect(mocks.remove).toHaveBeenCalledWith({ where: { id: 'someone-elses-id', ownerId: 'owner-a' } }); });
  it('asigna propietario de sesión, sin aceptar el cuerpo como autorización', async () => { mocks.create.mockResolvedValue({ id: 'new' }); expect((await POST(request('POST', { title: 'Comprar café' }))).status).toBe(201); expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ title: 'Comprar café', ownerId: 'owner-a' }) }); expect((await POST(request('POST', { title: 'x', ownerId: 'owner-b' }))).status).toBe(400); });
  it('rechaza cuerpos excesivos sin escribir', async () => { expect((await POST(request('POST', { title: 'x'.repeat(21000) }))).status).toBe(400); expect(mocks.create).not.toHaveBeenCalled(); });
  it('no filtra detalles internos de errores de base', async () => { mocks.create.mockRejectedValue(new Error('private connection credentials')); const response = await POST(request('POST', { title: 'x' })); expect(response.status).toBe(503); expect(await response.text()).not.toContain('credentials'); });
});
