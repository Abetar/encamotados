import 'server-only';
import { db } from './db';
import { qstashConfiguration, publishExternalReminder, cancelExternalReminder, QStashError, type QStashConfig } from './qstash';
import type { Reminder } from '@/generated/prisma';
import { reminderExpiresAt } from './reminder-plan';

const HORIZON = 7 * 86400_000 - 60_000;
type Transport = { publish: typeof publishExternalReminder; cancel: typeof cancelExternalReminder };
const transport: Transport = { publish: publishExternalReminder, cancel: cancelExternalReminder };
// PostgreSQL is the outbox. No provider call runs inside a DB transaction.
export async function reconcileReminderSchedules(store = db, config: QStashConfig | null = qstashConfiguration(), ownerId: string | null = null, now = new Date(), provider: Transport = transport) {
  if (!config) return { claimed: 0, scheduled: 0, failed: 0 };
  const started = Date.now();
  const horizon = new Date(now.getTime() + HORIZON);
  const stale = new Date(now.getTime() - 15 * 60_000);
  const leaseUntil = new Date(now.getTime() + 60_000);
  const rows = await store.$queryRaw<Reminder[]>`UPDATE "Reminder" SET "externalLeaseUntil" = ${leaseUntil}
    WHERE "id" IN (SELECT "id" FROM "Reminder" WHERE (${ownerId}::text IS NULL OR "ownerId" = ${ownerId})
      AND ("externalLeaseUntil" IS NULL OR "externalLeaseUntil" <= ${now})
      AND ("externalRetryAt" IS NULL OR "externalRetryAt" <= ${now})
      AND (("state" = 'PENDING' AND "dueAt" <= ${horizon} AND EXISTS (SELECT 1 FROM "PushSubscription" p WHERE p."ownerId" = "Reminder"."ownerId") AND ("lockedUntil" IS NULL OR "lockedUntil" <= ${horizon})
        AND ("externalMessageId" IS NULL OR "externalVersion" IS DISTINCT FROM "version" OR "externalScheduledAt" < "lockedUntil" OR "externalScheduledAt" < ${stale}))
        OR ("state" IN ('SENT','CANCELLED','FAILED','BLOCKED') AND "externalMessageId" IS NOT NULL))
      ORDER BY "externalRetryAt" NULLS FIRST, "dueAt" LIMIT 10 FOR UPDATE SKIP LOCKED) RETURNING *`;
  let scheduled = 0, failed = 0;
  for (const row of rows) {
    if (Date.now() - started > 20_000) break;
    const guard = { id: row.id, ownerId: row.ownerId, version: row.version, externalLeaseUntil: leaseUntil };
    try {
      if (row.externalMessageId) await provider.cancel(config, row.externalMessageId);
      if (row.state === 'PENDING' && row.dueAt && reminderExpiresAt(row.dueAt, row.kind) <= now.getTime()) {
        await store.reminder.updateMany({ where: guard, data: { state: 'CANCELLED', reason: 'PASSED', externalMessageId: null, externalVersion: null, externalScheduledAt: null, externalRetryAt: null, externalLeaseUntil: null } });
        continue;
      }
      if (row.state !== 'PENDING' || !row.dueAt) {
        await store.reminder.updateMany({ where: guard, data: { externalMessageId: null, externalVersion: null, externalScheduledAt: null, externalRetryAt: null, externalLeaseUntil: null } });
        continue;
      }
      const scheduledAt = new Date(Math.ceil(Math.max(row.dueAt.getTime(), row.lockedUntil?.getTime() ?? 0, now.getTime() + 1000) / 1000) * 1000);
      // A lease can be lost during a slow cancellation. Never publish as its owner afterwards.
      if (!await store.reminder.findFirst({ where: guard, select: { id: true } })) continue;
      const messageId = await provider.publish(config, { reminderId: row.id, version: row.version, scheduledAt }, now);
      const saved = await store.reminder.updateMany({ where: guard, data: { externalMessageId: messageId, externalVersion: row.version, externalScheduledAt: scheduledAt, externalRetryAt: null, externalLeaseUntil: null } });
      if (saved.count) scheduled++;
      // Lost lease/version: do not cancel a possibly deduplicated message owned
      // by a newer execution. Stale callbacks are inert, and later reconciliation heals.
    } catch (error) {
      failed++;
      const delay = error instanceof QStashError && error.status === 429 ? 60 : 5;
      await store.reminder.updateMany({ where: guard, data: { externalLeaseUntil: null, externalRetryAt: new Date(now.getTime() + delay * 60_000) } });
    }
  }
  await store.reminder.updateMany({ where: { id: { in: rows.map(row => row.id) }, externalLeaseUntil: leaseUntil }, data: { externalLeaseUntil: null } });
  return { claimed: rows.length, scheduled, failed };
}
