import { expect, it, vi } from 'vitest';
import { db } from '../src/lib/db';
import { reconcileReminderSchedules } from '../src/lib/reminder-scheduler';
import { createManagedTask, updateManagedTask } from '../src/lib/task-service';
import { taskInput } from '../src/lib/tasks';
import type { QStashConfig } from '../src/lib/qstash';
it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL scheduler: horizonte, CAS, concurrencia, cancelación y snooze; solo datos sintéticos', async () => {
  const now = new Date('2027-01-01T12:00:00Z');
  const config: QStashConfig = { token: 'synthetic', cronSecret: 'x'.repeat(40), apiUrl: 'https://qstash.upstash.io', destination: 'https://app.example/api/internal/reminders/wake' };
  let ownerId: string | undefined;
  try {
    const owner = await db.user.create({ data: {} }); ownerId = owner.id;
    await db.pushSubscription.create({ data: { ownerId: owner.id, endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`, p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } });
    const make = (title: string, at: string, repeat?: unknown) => db.$transaction(tx => createManagedTask(tx, owner.id, taskInput.parse({ title, reminder: { mode: 'AT', at }, ...(repeat ? { repeat } : {}) }), undefined, now), { timeout: 30_000 });
    const current = await make('QA scheduler', '2027-01-02T18:00:00Z');
    await make('QA fuera del horizonte', '2027-02-01T18:00:00Z');
    const publish = vi.fn().mockResolvedValue('message-1'), cancel = vi.fn().mockResolvedValue(undefined);
    await Promise.all([reconcileReminderSchedules(db, config, owner.id, now, { publish, cancel }), reconcileReminderSchedules(db, config, owner.id, now, { publish, cancel })]);
    expect(publish).toHaveBeenCalledTimes(1);
    await reconcileReminderSchedules(db, config, owner.id, now, { publish, cancel }); expect(publish).toHaveBeenCalledTimes(1);
    await db.$transaction(tx => updateManagedTask(tx, current.id, owner.id, { status: 'DONE' }, now), { timeout: 30_000 });
    await reconcileReminderSchedules(db, config, owner.id, now, { publish, cancel }); expect(cancel).toHaveBeenCalledWith(config, 'message-1');

    const recurring = await make('QA snooze', '2027-01-02T18:00:00Z', { frequency: 'DAILY', startOn: '2027-01-02' });
    await db.$transaction(tx => updateManagedTask(tx, recurring.id, owner.id, { reminderScope: 'ONCE', reminder: { mode: 'AT', at: '2027-01-02T20:00:00Z' } }, now), { timeout: 30_000 });
    // Saving the repetition settings must not turn a temporary snooze into policy.
    await db.$transaction(tx => updateManagedTask(tx, recurring.id, owner.id, { repeat: { frequency: 'DAILY', interval: 1, startOn: '2027-01-02' } }, now), { timeout: 30_000 });
    await db.$transaction(tx => updateManagedTask(tx, recurring.id, owner.id, { status: 'DONE' }, now), { timeout: 30_000 });
    const next = await db.task.findFirstOrThrow({ where: { recurrenceId: recurring.recurrenceId, status: 'OPEN', ownerId: owner.id } });
    expect(next.manualReminderAt?.toISOString()).toBe('2027-01-03T18:00:00.000Z');
    expect((await db.task.findUniqueOrThrow({ where: { id: recurring.id } })).manualReminderAt?.toISOString()).toBe('2027-01-02T20:00:00.000Z');
  } finally { if (ownerId) await db.user.deleteMany({ where: { id: ownerId } }); await db.$disconnect(); }
}, 90_000);
