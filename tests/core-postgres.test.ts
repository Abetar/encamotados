import { expect, it, vi } from 'vitest';
import { db } from '../src/lib/db';
import { createManagedTask, updateManagedTask } from '../src/lib/task-service';
import { runReminderTick } from '../src/lib/reminder-worker';
import { taskInput } from '../src/lib/tasks';
import { preferencesOf } from '../src/lib/automation';

it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL core: programación, estados, repetición, seguimiento y transporte; rollback', async () => {
  const rollback = new Error('ROLLBACK_CORE');
  try {
    await expect(db.$transaction(async tx => {
      const prefs = { ...preferencesOf(null), automatic: true, quietEnabled: false };
      const owner = await tx.user.create({ data: { reminderPreferences: prefs } });
      const other = await tx.user.create({ data: {} });
      const now = new Date('2027-01-15T16:00:00Z');
      const account = { timezone: owner.timezone, reminderPreferences: prefs };
      const create = (title: string, extra = {}) => createManagedTask(tx, owner.id, taskInput.parse({ title, dueOn: '2027-01-15', timing: { timezone: owner.timezone, dueTime: '10:35' }, ...extra }), account, now);
      const task = await create('Aviso sintético');
      expect(await updateManagedTask(tx, task.id, other.id, { status: 'DONE' }, now)).toBeNull();
      const device = await tx.pushSubscription.create({ data: { ownerId: owner.id, endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`, p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } });
      // All DB effects remain in the outer transaction. Transport is injected.
      const store = Object.assign(Object.create(tx), { $transaction: async (run: (client: typeof tx) => unknown) => run(tx) }) as unknown as typeof db;
      const send = vi.fn().mockResolvedValue({});
      const tick = (at: Date) => runReminderTick(store, send, at, owner.id);
      const due = new Date('2027-01-15T16:05:01Z');
      expect((await tick(due)).processed).toBe(1);
      expect(send).toHaveBeenCalledTimes(1);
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: task.id } })).state).toBe('SENT');
      expect((await tx.pushDelivery.findFirstOrThrow({ where: { ownerId: owner.id } })).shownAt).toBeNull();
      await tick(due); expect(send).toHaveBeenCalledTimes(1);
      await updateManagedTask(tx, task.id, owner.id, { status: 'DONE' }, due);
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: task.id } })).state).toBe('CANCELLED');
      await updateManagedTask(tx, task.id, owner.id, { status: 'OPEN' }, due);
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: task.id } })).dueAt).toBeNull();

      const retry = await create('Reintento sintético');
      send.mockRejectedValueOnce({ statusCode: 503 });
      await tick(due);
      const pending = await tx.reminder.findFirstOrThrow({ where: { taskId: retry.id } });
      expect(pending).toMatchObject({ state: 'PENDING', attempts: 1 });
      const count = send.mock.calls.length; await tick(new Date(due.getTime() + 60_000)); expect(send.mock.calls.length).toBe(count);
      await tick(new Date(due.getTime() + 3 * 60_000));
      expect((await tx.reminder.findUniqueOrThrow({ where: { id: pending.id } })).state).toBe('SENT');

      const invalid = await create('Dispositivo vencido');
      send.mockRejectedValueOnce({ statusCode: 410 }); await tick(due);
      expect(await tx.pushSubscription.findUnique({ where: { id: device.id } })).toBeNull();
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: invalid.id } })).reason).toBe('NO_DEVICE');

      const repeated = await create('Mensual sintético', { dueOn: '2027-01-31', repeat: { frequency: 'MONTHLY', startOn: '2027-01-31' } });
      await updateManagedTask(tx, repeated.id, owner.id, { status: 'DONE' }, new Date('2027-01-31T18:00:00Z'));
      await updateManagedTask(tx, repeated.id, owner.id, { status: 'DONE' }, new Date('2027-01-31T18:00:01Z'));
      const occurrences = await tx.task.findMany({ where: { recurrenceId: repeated.recurrenceId }, orderBy: { occurrenceOn: 'asc' } });
      expect(occurrences.map(row => row.occurrenceOn)).toEqual(['2027-01-31', '2027-02-28']);
      const next = occurrences[1];
      await updateManagedTask(tx, next.id, owner.id, { followUpOn: '2027-03-01' }, now);
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: next.id, kind: 'FOLLOW_UP' } })).state).toBe('PENDING');
      await updateManagedTask(tx, next.id, owner.id, { followUpOn: null, repeat: null }, now);
      expect((await tx.reminder.findFirstOrThrow({ where: { taskId: next.id, kind: 'FOLLOW_UP' } })).state).toBe('CANCELLED');
      await updateManagedTask(tx, next.id, owner.id, { status: 'DONE' }, now);
      expect(await tx.task.count({ where: { recurrenceId: repeated.recurrenceId } })).toBe(2);
      await tx.user.delete({ where: { id: owner.id } });
      expect(await tx.reminder.count({ where: { ownerId: owner.id } })).toBe(0);
      expect(await tx.recurrence.count({ where: { ownerId: owner.id } })).toBe(0);
      expect(await tx.pushDelivery.count({ where: { ownerId: owner.id } })).toBe(0);
      throw rollback;
    }, { timeout: 90_000, maxWait: 10_000 })).rejects.toBe(rollback);
  } finally { await db.$disconnect(); }
}, 100_000);

it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL: dos ejecutores concurrentes y recuperación de lease vencido', async () => {
  const now = new Date('2027-02-05T18:00:00Z');
  let ownerId: string | undefined;
  try {
    const owner = await db.user.create({ data: { reminderPreferences: { ...preferencesOf(null), quietEnabled: false } } }); ownerId = owner.id;
    const task = await db.$transaction(tx => createManagedTask(tx, owner.id, taskInput.parse({ title: 'QA concurrencia temporal', reminder: { mode: 'AT', at: new Date(now.getTime() + 60_000).toISOString() } }), undefined, now), { timeout: 30_000, maxWait: 10_000 });
    await db.pushSubscription.create({ data: { ownerId: owner.id, endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`, p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } });
    const send = vi.fn().mockResolvedValue({});
    const at = new Date(now.getTime() + 61_000);
    await Promise.all([runReminderTick(db, send, at, owner.id), runReminderTick(db, send, at, owner.id)]);
    expect(send).toHaveBeenCalledTimes(1);
    await db.reminder.updateMany({ where: { taskId: task.id }, data: { state: 'PROCESSING', lockedUntil: new Date(at.getTime() - 1), leaseToken: 'abandoned', attempts: 1 } });
    await runReminderTick(db, send, at, owner.id);
    expect(send).toHaveBeenCalledTimes(1); // committed per-device receipt survives restart
    expect((await db.reminder.findFirstOrThrow({ where: { taskId: task.id } })).state).toBe('SENT');
  } finally { if (ownerId) await db.user.deleteMany({ where: { id: ownerId } }); await db.$disconnect(); }
}, 70_000);
