import 'server-only';
import { after } from 'next/server';
import { qstashConfiguration } from './qstash';
import { reconcileReminderSchedules } from './reminder-scheduler';
import { runReminderTick } from './reminder-worker';
import { db } from './db';
import { pushConfiguration } from './push-server';
// Register only after successful persistence; failures never change the HTTP save result.
export function scheduleAfterMutation(ownerId: string) {
  if (!qstashConfiguration() || process.env.REMINDER_RUNNER_ENABLED !== 'true' || !pushConfiguration()) return;
  try { after(async () => {
    try {
      // Also drains one bounded preference/timezone refresh for this account.
      if (process.env.REMINDER_RUNNER_ENABLED === 'true') await runReminderTick(db, undefined, new Date(), ownerId);
      const result = await reconcileReminderSchedules(db, undefined, ownerId);
      if (result.failed) console.warn('reminder_reconciliation_deferred');
    } catch { console.warn('reminder_reconciliation_deferred'); }
  }); } catch { console.warn('reminder_reconciliation_deferred'); }
}
