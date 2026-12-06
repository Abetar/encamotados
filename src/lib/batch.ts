import 'server-only';
import { createHash } from 'node:crypto';
import type { PrismaClient, Prisma } from '@/generated/prisma';
import { z } from 'zod';
import { db } from './db';
import { taskInput } from './tasks';
import { accountForSchedule, createManagedTask } from './task-service';

export const captureBatchInput = z.object({ requestId: z.string().uuid(), tasks: z.array(taskInput).min(1).max(20) }).strict();
export class CaptureConflict extends Error {}
type Batch = z.output<typeof captureBatchInput>;
type BatchStore = { captureSubmission: Pick<PrismaClient['captureSubmission'], 'findUnique'>; $transaction: <T>(run: (tx: Prisma.TransactionClient) => Promise<T>, options?: { timeout: number }) => Promise<T> };
export async function saveCaptureBatch(ownerId: string, input: Batch, store: BatchStore = db) {
  const requestHash = createHash('sha256').update(JSON.stringify(input.tasks)).digest('hex');
  const key = { ownerId_requestId: { ownerId, requestId: input.requestId } };
  const replay = async () => {
    const receipt = await store.captureSubmission.findUnique({ where: key });
    if (!receipt) return null;
    if (receipt.requestHash !== requestHash) throw new CaptureConflict('Esta captura ya fue guardada con otros datos. Recarga antes de repetirla.');
    return { ids: receipt.taskIds, replayed: true };
  };
  const previous = await replay();
  if (previous) return previous;
  try {
    return await store.$transaction(async tx => {
      const tasks = [];
      const account = await accountForSchedule(tx, ownerId);
      for (const task of input.tasks) tasks.push(await createManagedTask(tx, ownerId, task, account));
      const ids = tasks.map(task => task.id);
      await tx.captureSubmission.create({ data: { ownerId, requestId: input.requestId, requestHash, taskIds: ids } });
      return { ids, replayed: false };
    }, { timeout: 20_000 });
  } catch (error) {
    // The losing transaction rolls back all its tasks before replaying the winner.
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      const saved = await replay();
      if (saved) return saved;
    }
    throw error;
  }
}
