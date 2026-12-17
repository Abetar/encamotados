import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { db } from "./db";
import { preferencesOf } from "./automation";
import { reminderPlan, reminderExpiresAt } from "./reminder-plan";
import {
  accountForSchedule,
  lockOwnedTask,
  reminderScheduleKey,
  syncTaskReminders,
} from "./task-service";
import { outsideQuiet } from "./schedule-time";
import { sendWebPush } from "./push-server";
import type { Reminder } from "@/generated/prisma";

export async function runReminderTick(
  store = db,
  send = sendWebPush,
  now = new Date(),
  testOwnerId: string | null = null,
  target: { reminderId: string; version: number } | null = null,
) {
  const started = Date.now();
  const fixedClock = process.env.RUN_DATABASE_TESTS === '1' && Boolean(testOwnerId);
  const job = target ? null : await store.scheduleRefresh.findFirst({
    where: testOwnerId ? { ownerId: testOwnerId } : {},
    orderBy: { createdAt: "asc" },
  });
  if (job)
    await store.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT "ownerId" FROM "ScheduleRefresh" WHERE "ownerId" = ${job.ownerId} FOR UPDATE`;
        const refresh = await tx.scheduleRefresh.findUnique({
          where: { ownerId: job.ownerId },
        });
        if (!refresh) return;
        const user = await accountForSchedule(tx, job.ownerId);
        const tasks = await tx.task.findMany({
          where: {
            ownerId: job.ownerId,
            status: "OPEN",
            ...(refresh.cursor ? { id: { gt: refresh.cursor } } : {}),
          },
          orderBy: { id: "asc" },
          take: 20,
        });
        for (const candidate of tasks) {
          const task = await lockOwnedTask(tx, candidate.id, job.ownerId);
          if (task) await syncTaskReminders(tx, task, user, now);
        }
        if (tasks.length < 20)
          await tx.scheduleRefresh.delete({ where: { ownerId: job.ownerId } });
        else
          await tx.scheduleRefresh.update({
            where: { ownerId: job.ownerId },
            data: { cursor: tasks.at(-1)!.id },
          });
      },
      { timeout: 30_000 },
    );

  const lease = randomUUID(),
    until = new Date(now.getTime() + 90_000);
  const claimed = await store.$queryRaw<
    Reminder[]
  >`UPDATE "Reminder" SET "state" = 'PROCESSING', "leaseToken" = ${lease}, "lockedUntil" = ${until}, "attempts" = "attempts" + 1
    WHERE "id" IN (SELECT "id" FROM "Reminder" WHERE (${testOwnerId}::text IS NULL OR "ownerId" = ${testOwnerId}) AND (${target?.reminderId ?? null}::text IS NULL OR ("id" = ${target?.reminderId ?? null} AND "version" = ${target?.version ?? null}::int)) AND (("state" = 'PENDING' AND "dueAt" <= ${now} AND ("lockedUntil" IS NULL OR "lockedUntil" <= ${now})) OR ("state" = 'PROCESSING' AND "lockedUntil" < ${now})) ORDER BY "dueAt" LIMIT 20 FOR UPDATE SKIP LOCKED) RETURNING *`;
  let processed = 0;
  for (const claim of claimed) {
    if (Date.now() - started > 20_000) break;
    try {
      const prepared = await store.$transaction(
        async (tx) => {
          const task = await lockOwnedTask(tx, claim.taskId, claim.ownerId);
          if (!task) return;
          // Keep lease takeover from racing the preparation writes. Lock order
          // matches task mutations: task first, then reminder.
          await tx.$queryRaw`SELECT "id" FROM "Reminder" WHERE "id" = ${claim.id} AND "ownerId" = ${claim.ownerId} AND "leaseToken" = ${lease} AND "version" = ${claim.version} FOR UPDATE`;
          const row = await tx.reminder.findFirst({
            where: {
              id: claim.id,
              leaseToken: lease,
              version: claim.version,
              state: "PROCESSING",
            },
          });
          if (!row) return;
          const account = await accountForSchedule(tx, claim.ownerId);
          const prefs = preferencesOf(account.reminderPreferences);
          let plan = reminderPlan(
            task,
            prefs,
            account.timezone,
            claim.kind,
            now,
            true,
            { at: row.dueAt, reason: row.reason },
          );
          if (
            !plan.at ||
            !row.dueAt ||
            plan.at.getTime() !== row.dueAt.getTime()
          ) {
            // A changed schedule is not an existing overdue reminder. Replan
            // normally so a preference change cannot resurrect a past time.
            if (plan.at && plan.at <= now)
              plan = reminderPlan(
                task,
                prefs,
                account.timezone,
                claim.kind,
                now,
              );
            await tx.reminder.update({
              where: { id: row.id },
              data: {
                state: plan.at ? "PENDING" : "CANCELLED",
                dueAt: plan.at,
                reason: plan.reason,
                scheduleKey: reminderScheduleKey(
                  plan,
                  task.reminderMode,
                  account.timezone,
                ),
                version: { increment: 1 },
                leaseToken: null,
                lockedUntil: null,
                attempts: 0,
              },
            });
            return;
          }
          // Do not deliver a catch-up notification during quiet hours. Keep the
          // original dueAt so a deferral never extends the recovery deadline.
          const expiresAt = reminderExpiresAt(plan.at, row.kind);
          const permittedAt = outsideQuiet(now, account.timezone, prefs);
          if (!permittedAt || permittedAt.getTime() >= expiresAt) {
            await tx.reminder.update({
              where: { id: row.id },
              data: {
                state: "CANCELLED",
                dueAt: null,
                reason: "PASSED",
                scheduleKey: reminderScheduleKey(
                  { at: null, reason: "PASSED" },
                  task.reminderMode,
                  account.timezone,
                ),
                leaseToken: null,
                lockedUntil: null,
                version: { increment: 1 },
              },
            });
            return;
          }
          if (permittedAt > now) {
            await tx.reminder.update({
              where: { id: row.id },
              data: {
                state: "PENDING",
                leaseToken: null,
                lockedUntil: permittedAt,
                attempts: { decrement: 1 },
              },
            });
            return;
          }
          // Persist tokens before the network call so the service worker can
          // resolve them immediately. No network calls inside this transaction.
          const devices = await tx.pushSubscription.findMany({
            where: { ownerId: claim.ownerId },
            take: 5,
          });
          for (const device of devices)
            await tx.pushDelivery.upsert({
              where: {
                reminderId_subscriptionId_version: {
                  reminderId: claim.id,
                  subscriptionId: device.id,
                  version: claim.version,
                },
              },
              create: {
                ownerId: claim.ownerId,
                reminderId: claim.id,
                subscriptionId: device.id,
                version: claim.version,
              },
              update: {},
            });
          const deliveries = await tx.pushDelivery.findMany({
            where: { reminderId: row.id, version: row.version, ownerId: row.ownerId },
            select: { id: true },
          });
          return { row, expiresAt, deliveries, prefs, timezone: account.timezone };
        },
        { timeout: 30_000 },
      );
      if (!prepared) { processed++; continue; }
      const { row, expiresAt, deliveries, prefs, timezone } = prepared;
      const guard = { id: row.id, ownerId: row.ownerId, version: row.version,
        leaseToken: lease, state: "PROCESSING" };
      const topic = createHash("sha256").update(`${row.id}:${row.version}`)
        .digest("base64url").slice(0, 32);
      let accepted = 0, failures = 0, interrupted = false;
      // Tests use a fixed clock. Production accounts for elapsed execution time.
      const clock = () => fixedClock ? now : new Date(now.getTime() + Date.now() - started);
      for (const candidate of deliveries) {
        const at = clock();
        if (until.getTime() - at.getTime() < 10_000 || at.getTime() >= expiresAt ||
            (!fixedClock && Date.now() - started > 45_000)) {
          interrupted = true; break;
        }
        // Read current ownership and version immediately before dispatch. A
        // cancellation racing the actual send is still checked by the message API.
        const current = await store.reminder.findFirst({ where: { ...guard,
          lockedUntil: { gt: at } }, select: { id: true } });
        if (!current) { interrupted = true; break; }
        const delivery = await store.pushDelivery.findFirst({
          where: { id: candidate.id, ownerId: row.ownerId, version: row.version },
          include: { subscription: true },
        });
        if (!delivery) continue;
        if (delivery.acceptedAt || delivery.shownAt) { accepted++; continue; }
        const dispatchAt = clock();
        const permitted = outsideQuiet(dispatchAt, timezone, prefs);
        const ttlSeconds = Math.min(3600, Math.floor((expiresAt - dispatchAt.getTime()) / 1000));
        if (ttlSeconds <= 0 || until.getTime() - dispatchAt.getTime() < 10_000 ||
            !permitted || permitted > dispatchAt) { interrupted = true; break; }
        try {
          await send(delivery.subscription, { token: delivery.token }, topic, ttlSeconds);
        } catch (error) {
          const status = error && typeof error === "object" && "statusCode" in error
            ? Number(error.statusCode) : 0;
          if (status === 404 || status === 410) {
            // Do not remove a subscription that was refreshed during the send.
            await store.pushSubscription.deleteMany({ where: {
              id: delivery.subscriptionId, ownerId: row.ownerId,
              endpoint: delivery.subscription.endpoint,
              p256dh: delivery.subscription.p256dh, auth: delivery.subscription.auth,
            } });
          } else failures++;
          continue;
        }
        // Commit each accepted receipt independently. A database error here is
        // not a transport error; the outer recovery path handles it.
        await store.pushDelivery.updateMany({ where: { id: delivery.id,
          ownerId: row.ownerId, version: row.version, acceptedAt: null },
          data: { state: "ACCEPTED", acceptedAt: clock() } });
        accepted++;
      }
      if (interrupted) {
        // Release only our still-current lease. Preserve receipts already stored.
        await store.reminder.updateMany({ where: guard, data: {
          state: "PENDING", leaseToken: null, lockedUntil: null,
          attempts: { decrement: 1 },
        } });
      } else {
        const retry = failures > 0 && row.attempts < 3;
        await store.reminder.updateMany({ where: guard, data: {
          state: retry ? "PENDING" : failures ? (accepted ? "SENT" : "FAILED") : accepted ? "SENT" : "BLOCKED",
          reason: failures ? "TRANSPORT_ERROR" : !accepted ? "NO_DEVICE" : null,
          acceptedAt: accepted ? clock() : null,
          leaseToken: null,
          lockedUntil: retry ? new Date(clock().getTime() + Math.min(15, 2 ** row.attempts) * 60_000) : null,
        } });
      }
      processed++;
    } catch {
      // A lost lease is retried after expiry. No user content/transport errors logged.
      await store.reminder.updateMany({
        where: { id: claim.id, ownerId: claim.ownerId, leaseToken: lease, version: claim.version, state: "PROCESSING" },
        data: {
          state: claim.attempts >= 3 ? "FAILED" : "PENDING",
          reason: "RETRY",
          leaseToken: null,
          lockedUntil: new Date(now.getTime() + 5 * 60_000),
        },
      });
    }
  }
  await store.reminder.updateMany({
    where: { leaseToken: lease, state: "PROCESSING" },
    data: {
      state: "PENDING",
      leaseToken: null,
      lockedUntil: null,
      attempts: { decrement: 1 },
    },
  });
  // Integration tests scope all work to synthetic owners and never run global retention.
  if (testOwnerId || target) return { processed, claimed: claimed.length };
  // Bounded retention work at most once per day, not an unbounded global sweep.
  await store.schedulerState.upsert({
    where: { id: "retention" },
    create: { id: "retention", nextCleanupAt: now },
    update: {},
  });
  const cleanup = await store.schedulerState.updateMany({
    where: { id: "retention", nextCleanupAt: { lte: now } },
    data: { nextCleanupAt: new Date(now.getTime() + 86400_000) },
  });
  if (cleanup.count) {
    const cutoff = new Date(now.getTime() - 30 * 86400_000),
      receipts = new Date(now.getTime() - 90 * 86400_000);
    await store.$executeRaw`DELETE FROM "Reminder" WHERE "id" IN (SELECT "id" FROM "Reminder" WHERE "state" IN ('SENT','CANCELLED','FAILED') AND "updatedAt" < ${cutoff} LIMIT 100)`;
    await store.$executeRaw`DELETE FROM "PushDelivery" WHERE "id" IN (SELECT "id" FROM "PushDelivery" WHERE "createdAt" < ${cutoff} LIMIT 100)`;
    await store.$executeRaw`DELETE FROM "CaptureSubmission" WHERE ("ownerId","requestId") IN (SELECT "ownerId","requestId" FROM "CaptureSubmission" WHERE "createdAt" < ${receipts} LIMIT 100)`;
  }
  return { processed, claimed: claimed.length };
}
