import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ session: vi.fn(), query: vi.fn(), update: vi.fn(), remove: vi.fn(), create: vi.fn(), user: vi.fn(), find: vi.fn(), transaction: vi.fn() }));
vi.mock('../src/lib/db', () => ({ db: { $transaction: mocks.transaction, $queryRaw: mocks.query, user: { findUniqueOrThrow: mocks.user } } }));
vi.mock('../src/lib/auth', () => ({ getSession: mocks.session }));
import { PATCH, DELETE } from '../src/app/api/tasks/[id]/route';
import { POST } from '../src/app/api/tasks/route';
const context = { params: Promise.resolve({ id: 'task-id' }) };
const owned = { id: 'task-id', ownerId: 'owner-a', status: 'OPEN', reminderMode: 'INHERIT', recurrenceId: null, timing: null };
function request(method: string, body?: unknown, origin = 'http://localhost:3000') { return new Request('http://localhost:3000/api/tasks/task-id', { method, headers: { origin, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
beforeEach(() => {
  vi.resetAllMocks(); process.env.NEXTAUTH_URL = 'http://localhost:3000';
  mocks.session.mockResolvedValue({ user: { id: 'owner-a' } }); mocks.query.mockResolvedValue([{ hits: 1 }]); mocks.user.mockResolvedValue({ timezone: 'America/Mexico_City', reminderPreferences: null }); mocks.find.mockResolvedValue(null);
  mocks.update.mockImplementation(async ({ data }) => ({ ...owned, ...data }));
  mocks.transaction.mockImplementation(async run => run({ $queryRaw: mocks.query, user: { findUniqueOrThrow: mocks.user }, task: { findFirst: mocks.find, update: mocks.update, deleteMany: mocks.remove, create: mocks.create }, reminder: { findMany: async () => [] } }));
});
describe('autorización y transacciones de pendientes', () => {
  it('rechaza escritura sin sesión', async () => { mocks.session.mockResolvedValue(null); expect((await POST(request('POST', { title: 'x' }))).status).toBe(401); expect(mocks.transaction).not.toHaveBeenCalled(); });
  it('rechaza otro origen antes de acceder a DB', async () => { expect((await PATCH(request('PATCH', { status: 'DONE' }, 'https://other.example'), context)).status).toBe(403); expect(mocks.query).not.toHaveBeenCalled(); });
  it('rechaza Fetch Metadata cross-site aunque presente un Origin coincidente', async () => { const input = request('POST', { title: 'x' }); input.headers.set('sec-fetch-site', 'cross-site'); expect((await POST(input)).status).toBe(403); expect(mocks.query).not.toHaveBeenCalled(); });
  it('limita escritura mediante cuota persistente', async () => { mocks.query.mockResolvedValue([{ hits: 61 }]); expect((await POST(request('POST', { title: 'x' }))).status).toBe(429); expect(mocks.create).not.toHaveBeenCalled(); });
  it('actualizar ID ajeno no permite alcanzar la mutación', async () => { expect((await PATCH(request('PATCH', { status: 'DONE' }), context)).status).toBe(404); expect(mocks.find).toHaveBeenCalledWith({ where: { id: 'task-id', ownerId: 'owner-a' } }); expect(mocks.update).not.toHaveBeenCalled(); });
  it('eliminar ID ajeno no permite borrar', async () => { expect((await DELETE(request('DELETE'), context)).status).toBe(404); expect(mocks.find).toHaveBeenCalledWith({ where: { id: 'task-id', ownerId: 'owner-a' } }); expect(mocks.remove).not.toHaveBeenCalled(); });
  it('propietario sale de sesión y se rechaza ownerId del cuerpo', async () => { mocks.create.mockResolvedValue({ id: 'new' }); expect((await POST(request('POST', { title: 'Comprar café' }))).status).toBe(201); expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ title: 'Comprar café', ownerId: 'owner-a' }) }); expect((await POST(request('POST', { title: 'x', ownerId: 'owner-b' }))).status).toBe(400); });
  it('rechaza cuerpos excesivos', async () => { expect((await POST(request('POST', { title: 'x'.repeat(21000) }))).status).toBe(400); expect(mocks.create).not.toHaveBeenCalled(); });
  it('no filtra errores privados de infraestructura', async () => { mocks.create.mockRejectedValue(new Error('private connection credentials')); const response = await POST(request('POST', { title: 'x' })); expect(response.status).toBe(503); expect(await response.text()).not.toContain('credentials'); });
  it('creación respeta null, prioridad y categoría explícitos', async () => { mocks.create.mockResolvedValue({ id: 'new' }); await POST(request('POST', { title: 'Pagar tarjeta mañana urgente', category: 'Personal', dueOn: null, plannedOn: null, priority: 'LOW' })); expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ dueOn: null, plannedOn: null, priority: 'LOW', category: 'Personal' }) }); });
  it('mover/quitar fecha conserva vencimiento y no reinterpreta el título', async () => { mocks.find.mockResolvedValue(owned); await PATCH(request('PATCH', { plannedOn: '2026-12-05' }), context); expect(mocks.update).toHaveBeenLastCalledWith({ where: { id: 'task-id' }, data: { plannedOn: '2026-12-05' } }); await PATCH(request('PATCH', { plannedOn: null }), context); expect(mocks.update).toHaveBeenLastCalledWith({ where: { id: 'task-id' }, data: { plannedOn: null } }); });
});
