import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ authorize: vi.fn(), read: vi.fn(), receipt: vi.fn(), create: vi.fn(), saveReceipt: vi.fn(), transaction: vi.fn() }));
vi.mock('../src/lib/db', () => ({ db: { captureSubmission: { findUnique: mocks.receipt }, $transaction: mocks.transaction } }));
vi.mock('../src/lib/http', () => ({ authorizeMutation: mocks.authorize, readBody: mocks.read }));
import { captureBatchInput, saveCaptureBatch, CaptureConflict } from '../src/lib/batch';
import { POST } from '../src/app/api/tasks/batch/route';
const requestId = '68f2667b-0261-48ac-ab90-d38ffbd489a1';
const raw = { requestId, tasks: [{ title: 'Comprar pan', timing: { timezone: 'America/Mexico_City', plannedTime: '18:00' } }, { title: 'Pagar luz' }] };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.authorize.mockResolvedValue({ userId: 'owner' }); mocks.read.mockResolvedValue(raw); mocks.receipt.mockResolvedValue(null);
  mocks.create.mockResolvedValueOnce({ id: 'a' }).mockResolvedValueOnce({ id: 'b' });
  mocks.transaction.mockImplementation(async run => run({ user: { findUniqueOrThrow: async () => ({ timezone: 'America/Mexico_City', reminderPreferences: null }) }, task: { create: mocks.create }, captureSubmission: { create: mocks.saveReceipt } }));
});
describe('lotes confirmados', () => {
  it('guarda todo bajo propietario de sesión en una transacción y no almacena texto original', async () => {
    const result = await saveCaptureBatch('owner', captureBatchInput.parse(raw));
    expect(result).toEqual({ ids: ['a', 'b'], replayed: false });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ ownerId: 'owner' }) }));
    expect(mocks.saveReceipt.mock.calls[0][0].data).not.toHaveProperty('originalText');
  });
  it('reintento con misma clave y contenido no vuelve a escribir', async () => {
    await saveCaptureBatch('owner', captureBatchInput.parse(raw));
    const receipt = mocks.saveReceipt.mock.calls[0][0].data;
    mocks.receipt.mockResolvedValue(receipt);
    expect(await saveCaptureBatch('owner', captureBatchInput.parse(raw))).toEqual({ ids: ['a', 'b'], replayed: true });
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
  });
  it('misma clave con otro contenido da conflicto en vez de duplicar', async () => {
    mocks.receipt.mockResolvedValue({ taskIds: ['a'], requestHash: 'different' });
    await expect(saveCaptureBatch('owner', captureBatchInput.parse(raw))).rejects.toBeInstanceOf(CaptureConflict);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it('recupera recibo del ganador tras carrera de claves únicas', async () => {
    await saveCaptureBatch('owner', captureBatchInput.parse(raw));
    const receipt = mocks.saveReceipt.mock.calls[0][0].data;
    mocks.receipt.mockResolvedValueOnce(null).mockResolvedValueOnce(receipt);
    mocks.transaction.mockRejectedValueOnce({ code: 'P2002' });
    expect(await saveCaptureBatch('owner', captureBatchInput.parse(raw))).toEqual({ ids: ['a', 'b'], replayed: true });
  });
  it('no permite inyectar owner, horarios inválidos o más de20 tareas', () => {
    expect(captureBatchInput.safeParse({ ...raw, ownerId: 'other' }).success).toBe(false);
    expect(captureBatchInput.safeParse({ requestId, tasks: [{ title: 'x', ownerId: 'other' }] }).success).toBe(false);
    expect(captureBatchInput.safeParse({ requestId, tasks: [{ title: 'x', timing: { timezone: 'X', dueTime: '25:00' } }] }).success).toBe(false);
    expect(captureBatchInput.safeParse({ requestId, tasks: Array(21).fill({ title: 'x' }) }).success).toBe(false);
  });
  it('no sesión no accede a recibos ni escribe', async () => {
    mocks.authorize.mockResolvedValue({ error: Response.json({}, { status: 401 }) });
    expect((await POST(new Request('http://localhost/api/tasks/batch', { method: 'POST' }))).status).toBe(401);
    expect(mocks.receipt).not.toHaveBeenCalled();
  });
  it('si falla el almacenamiento responde503 conservando posibilidad de reintento', async () => {
    mocks.transaction.mockRejectedValue(new Error('private credentials'));
    const response = await POST(new Request('http://localhost/api/tasks/batch', { method: 'POST' }));
    expect(response.status).toBe(503); expect(await response.text()).not.toContain('credentials');
  });
  it('el recibo siempre se consulta dentro del usuario autenticado', async () => {
    await saveCaptureBatch('owner-b', captureBatchInput.parse(raw));
    expect(mocks.receipt).toHaveBeenCalledWith({ where: { ownerId_requestId: { ownerId: 'owner-b', requestId } } });
  });
});
