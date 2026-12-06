import { expect, it } from 'vitest';
import type { Prisma } from '@/generated/prisma';
import { randomUUID } from 'node:crypto';
import { db } from '../src/lib/db';
import { captureBatchInput, saveCaptureBatch } from '../src/lib/batch';

it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL: lote atómico, reintento, conflicto, aislamiento y horario; todo se revierte', async () => {
  const rollback = new Error('ROLLBACK_CAPTURE_TEST');
  try {
    await expect(db.$transaction(async tx => {
      const a = await tx.user.create({ data: {} });
      const b = await tx.user.create({ data: {} });
      const store = {
        captureSubmission: tx.captureSubmission,
        $transaction: async <T>(run: (client: Prisma.TransactionClient) => Promise<T>): Promise<T> => {
          await tx.$executeRaw`SAVEPOINT capture_test`;
          try {
            const result = await run(tx);
            await tx.$executeRaw`RELEASE SAVEPOINT capture_test`;
            return result;
          } catch (error) {
            await tx.$executeRaw`ROLLBACK TO SAVEPOINT capture_test`;
            await tx.$executeRaw`RELEASE SAVEPOINT capture_test`;
            throw error;
          }
        },
      };
      const input = captureBatchInput.parse({ requestId: randomUUID(), tasks: [{ title: 'Cobrar prueba', dueOn: '2027-01-15', timing: { timezone: 'America/Mexico_City', dueTime: '18:00', dueTimeApproximate: true, dueRelation: 'BEFORE', reminderRequested: true } }, { title: 'Comprar prueba', plannedOn: '2027-01-16', timing: { timezone: 'America/Mexico_City', plannedTime: '19:00', plannedTimeApproximate: true } }] });
      const saved = await saveCaptureBatch(a.id, input, store);
      expect(saved.ids).toHaveLength(2);
      expect((await tx.task.findUniqueOrThrow({ where: { id: saved.ids[0] } })).timing).toMatchObject({ dueTime: '18:00', dueTimeApproximate: true, dueRelation: 'BEFORE' });
      expect((await tx.task.findUniqueOrThrow({ where: { id: saved.ids[1] } })).timing).toMatchObject({ plannedTime: '19:00', plannedTimeApproximate: true });
      expect(await saveCaptureBatch(a.id, input, store)).toMatchObject({ ids: saved.ids, replayed: true });
      expect(await tx.task.count({ where: { ownerId: a.id } })).toBe(2);
      await expect(saveCaptureBatch(a.id, { ...input, tasks: [{ ...input.tasks[0], title: 'Otro contenido' }] }, store)).rejects.toThrow('otros datos');
      const other = await saveCaptureBatch(b.id, input, store);
      expect(other.ids.some(id => saved.ids.includes(id))).toBe(false);
      expect(await tx.task.count({ where: { ownerId: b.id, id: { in: saved.ids } } })).toBe(0);
      const failed = { ...input, requestId: randomUUID(), tasks: [input.tasks[0], { ...input.tasks[1], title: 'x'.repeat(201) }] };
      await expect(saveCaptureBatch(a.id, failed, store)).rejects.toBeDefined();
      expect(await tx.task.count({ where: { ownerId: a.id } })).toBe(2);
      expect(await tx.captureSubmission.count({ where: { ownerId: a.id, requestId: failed.requestId } })).toBe(0);
      throw rollback;
    }, { timeout: 60_000, maxWait: 10_000 })).rejects.toBe(rollback);
  } finally { await db.$disconnect(); }
}, 70_000);
