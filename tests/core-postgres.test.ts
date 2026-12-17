import { afterAll, expect, it, vi } from "vitest";
import { db } from "../src/lib/db";
import { createManagedTask, updateManagedTask } from "../src/lib/task-service";
import { runReminderTick } from "../src/lib/reminder-worker";
import { taskInput } from "../src/lib/tasks";
import { preferencesOf } from "../src/lib/automation";

// Disconnect Prisma only after all tests have finished.
afterAll(async () => {
  await db.$disconnect();
});

// ======================================================
// CORE: REMINDERS, RECURRENCES, FOLLOW-UP AND TRANSPORT
// ======================================================

it.runIf(process.env.RUN_DATABASE_TESTS === "1")(
  "PostgreSQL core: programación, estados, repetición, seguimiento y transporte; rollback",
  async () => {
    const rollback = new Error("ROLLBACK_CORE");

    await expect(
      db.$transaction(
        async (tx) => {
          const prefs = {
            ...preferencesOf(null),
            automatic: true,
            quietEnabled: false,
          };

          const owner = await tx.user.create({
            data: { reminderPreferences: prefs },
          });

          const other = await tx.user.create({
            data: {},
          });

          const now = new Date("2027-01-15T16:00:00Z");

          const account = {
            timezone: owner.timezone,
            reminderPreferences: prefs,
          };

          const create = (title: string, extra = {}) =>
            createManagedTask(
              tx,
              owner.id,
              taskInput.parse({
                title,
                dueOn: "2027-01-15",
                timing: {
                  timezone: owner.timezone,
                  dueTime: "10:35", reminderLeadMinutes: 30,
                },
                ...extra,
              }),
              account,
              now,
            );

          const task = await create("Aviso sintético");

          expect(
            await updateManagedTask(
              tx,
              task.id,
              other.id,
              { status: "DONE" },
              now,
            ),
          ).toBeNull();

          const device = await tx.pushSubscription.create({
            data: {
              ownerId: owner.id,
              endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`,
              p256dh: "A".repeat(87),
              auth: "B".repeat(22),
            },
          });

          // All DB effects remain in the outer transaction.
          // Transport is injected.
          const store = {
            scheduleRefresh: tx.scheduleRefresh,
            reminder: tx.reminder,
            pushSubscription: tx.pushSubscription,
            pushDelivery: tx.pushDelivery,
            schedulerState: tx.schedulerState,
            captureSubmission: tx.captureSubmission,

            $queryRaw: tx.$queryRaw.bind(tx),
            $executeRaw: tx.$executeRaw.bind(tx),

            $transaction: async (run: (client: typeof tx) => unknown) =>
              run(tx),
          } as unknown as typeof db;

          const send = vi.fn().mockResolvedValue({});

          const tick = (at: Date) => runReminderTick(store, send, at, owner.id);

          const due = new Date("2027-01-15T16:05:01Z");

          expect((await tick(due)).processed).toBe(1);

          expect(send).toHaveBeenCalledTimes(1);

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: { taskId: task.id },
              })
            ).state,
          ).toBe("SENT");

          expect(
            (
              await tx.pushDelivery.findFirstOrThrow({
                where: { ownerId: owner.id },
              })
            ).shownAt,
          ).toBeNull();

          await tick(due);

          expect(send).toHaveBeenCalledTimes(1);

          await updateManagedTask(
            tx,
            task.id,
            owner.id,
            { status: "DONE" },
            due,
          );

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: { taskId: task.id },
              })
            ).state,
          ).toBe("CANCELLED");

          await updateManagedTask(
            tx,
            task.id,
            owner.id,
            { status: "OPEN" },
            due,
          );

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: { taskId: task.id },
              })
            ).dueAt,
          ).toBeNull();

          // Retry handling

          const retry = await create("Reintento sintético");

          send.mockRejectedValueOnce({
            statusCode: 503,
          });

          await tick(due);

          const pending = await tx.reminder.findFirstOrThrow({
            where: { taskId: retry.id },
          });

          expect(pending).toMatchObject({
            state: "PENDING",
            attempts: 1,
          });

          const count = send.mock.calls.length;

          await tick(new Date(due.getTime() + 60_000));

          expect(send.mock.calls.length).toBe(count);

          await tick(new Date(due.getTime() + 3 * 60_000));

          expect(
            (
              await tx.reminder.findUniqueOrThrow({
                where: { id: pending.id },
              })
            ).state,
          ).toBe("SENT");

          // Expired push subscription

          const invalid = await create("Dispositivo vencido");

          send.mockRejectedValueOnce({
            statusCode: 410,
          });

          await tick(due);

          expect(
            await tx.pushSubscription.findUnique({
              where: { id: device.id },
            }),
          ).toBeNull();

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: { taskId: invalid.id },
              })
            ).reason,
          ).toBe("NO_DEVICE");

          // Monthly recurrence

          const repeated = await create("Mensual sintético", {
            dueOn: "2027-01-31",
            repeat: {
              frequency: "MONTHLY",
              startOn: "2027-01-31",
            },
          });

          await updateManagedTask(
            tx,
            repeated.id,
            owner.id,
            { status: "DONE" },
            new Date("2027-01-31T18:00:00Z"),
          );

          await updateManagedTask(
            tx,
            repeated.id,
            owner.id,
            { status: "DONE" },
            new Date("2027-01-31T18:00:01Z"),
          );

          const occurrences = await tx.task.findMany({
            where: {
              recurrenceId: repeated.recurrenceId,
            },
            orderBy: {
              occurrenceOn: "asc",
            },
          });

          expect(occurrences.map((row) => row.occurrenceOn)).toEqual([
            "2027-01-31",
            "2027-02-28",
          ]);

          const next = occurrences[1];

          // Follow-up reminders

          await updateManagedTask(
            tx,
            next.id,
            owner.id,
            {
              followUpOn: "2027-03-01",
            },
            now,
          );

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: {
                  taskId: next.id,
                  kind: "FOLLOW_UP",
                },
              })
            ).state,
          ).toBe("PENDING");

          await updateManagedTask(
            tx,
            next.id,
            owner.id,
            {
              followUpOn: null,
              repeat: null,
            },
            now,
          );

          expect(
            (
              await tx.reminder.findFirstOrThrow({
                where: {
                  taskId: next.id,
                  kind: "FOLLOW_UP",
                },
              })
            ).state,
          ).toBe("CANCELLED");

          await updateManagedTask(
            tx,
            next.id,
            owner.id,
            { status: "DONE" },
            now,
          );

          expect(
            await tx.task.count({
              where: {
                recurrenceId: repeated.recurrenceId,
              },
            }),
          ).toBe(2);

          // Account deletion and cascade

          await tx.user.delete({
            where: { id: owner.id },
          });

          expect(
            await tx.reminder.count({
              where: { ownerId: owner.id },
            }),
          ).toBe(0);

          expect(
            await tx.recurrence.count({
              where: { ownerId: owner.id },
            }),
          ).toBe(0);

          expect(
            await tx.pushDelivery.count({
              where: { ownerId: owner.id },
            }),
          ).toBe(0);

          throw rollback;
        },
        {
          timeout: 90_000,
          maxWait: 10_000,
        },
      ),
    ).rejects.toBe(rollback);
  },
  100_000,
);

// ======================================================
// CONCURRENT WORKERS AND EXPIRED LEASE RECOVERY
// ======================================================

it.runIf(process.env.RUN_DATABASE_TESTS === "1")(
  "PostgreSQL: dos ejecutores concurrentes y recuperación de lease vencido",
  async () => {
    const now = new Date("2027-02-05T18:00:00Z");

    let ownerId: string | undefined;

    try {
      const owner = await db.user.create({
        data: {
          reminderPreferences: {
            ...preferencesOf(null),
            quietEnabled: false,
          },
        },
      });

      ownerId = owner.id;

      const task = await db.$transaction(
        (tx) =>
          createManagedTask(
            tx,
            owner.id,
            taskInput.parse({
              title: "QA concurrencia temporal",
              reminder: {
                mode: "AT",
                at: new Date(now.getTime() + 60_000).toISOString(),
              },
            }),
            undefined,
            now,
          ),
        {
          timeout: 30_000,
          maxWait: 10_000,
        },
      );

      await db.pushSubscription.create({
        data: {
          ownerId: owner.id,
          endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`,
          p256dh: "A".repeat(87),
          auth: "B".repeat(22),
        },
      });

      const send = vi.fn().mockResolvedValue({});

      const at = new Date(now.getTime() + 61_000);

      await Promise.all([
        runReminderTick(db, send, at, owner.id),
        runReminderTick(db, send, at, owner.id),
      ]);

      expect(send).toHaveBeenCalledTimes(1);

      await db.reminder.updateMany({
        where: {
          taskId: task.id,
        },
        data: {
          state: "PROCESSING",
          lockedUntil: new Date(at.getTime() - 1),
          leaseToken: "abandoned",
          attempts: 1,
        },
      });

      await runReminderTick(db, send, at, owner.id);

      // Committed per-device receipt survives restart.
      expect(send).toHaveBeenCalledTimes(1);

      expect(
        (
          await db.reminder.findFirstOrThrow({
            where: {
              taskId: task.id,
            },
          })
        ).state,
      ).toBe("SENT");
    } finally {
      // Remove only the synthetic test account.
      if (ownerId) {
        await db.user.deleteMany({
          where: {
            id: ownerId,
          },
        });
      }

      // Prisma remains connected for subsequent tests.
    }
  },
  70_000,
);

// ======================================================
// RECURRING TASK REMINDER PREFERENCES
// ======================================================

it.runIf(process.env.RUN_DATABASE_TESTS === "1")(
  "PostgreSQL: recurring tasks preserve reminder preferences",
  async () => {
    const rollback = new Error("ROLLBACK_RECURRING_REMINDERS");

    await expect(
      db.$transaction(
        async (tx) => {
          const prefs = {
            ...preferencesOf(null),
            automatic: true,
            quietEnabled: false,
          };

          const owner = await tx.user.create({
            data: {
              timezone: "America/Mexico_City",
              reminderPreferences: prefs,
            },
          });

          const now = new Date("2027-01-10T12:00:00Z");

          const completedAt = new Date("2027-01-15T18:00:00Z");

          const account = {
            timezone: owner.timezone,
            reminderPreferences: prefs,
          };

          const scenarios = [
            {
              title: "Manual reminder",
              reminder: {
                mode: "AT",
                at: "2027-01-14T18:00:00-06:00",
              },
              expectedMode: "MANUAL",
              expectedAt: "2027-02-15T00:00:00.000Z",
              expectedDueAt: "2027-02-15T00:00:00.000Z",
              expectedState: "PENDING",
            },
            {
              title: "Disabled reminder",
              reminder: {
                mode: "OFF",
              },
              expectedMode: "OFF",
              expectedAt: null,
              expectedDueAt: null,
              expectedState: "CANCELLED",
            },
            {
              title: "Automatic reminder",
              reminder: {
                mode: "AUTO",
              },
              expectedMode: "INHERIT",
              expectedAt: null,
              expectedDueAt: "2027-02-15T15:00:00.000Z",
              expectedState: "PENDING",
            },
          ];

          for (const scenario of scenarios) {
            const task = await createManagedTask(
              tx,
              owner.id,
              taskInput.parse({
                title: scenario.title,
                dueOn: "2027-01-15",
                repeat: {
                  frequency: "MONTHLY",
                  interval: 1,
                  startOn: "2027-01-15",
                },
                reminder: scenario.reminder,
              }),
              account,
              now,
            );

            expect(task.recurrenceId).not.toBeNull();

            // Complete the current occurrence.
            await updateManagedTask(
              tx,
              task.id,
              owner.id,
              { status: "DONE" },
              completedAt,
            );

            // Completing twice must not duplicate
            // the next occurrence.
            await updateManagedTask(
              tx,
              task.id,
              owner.id,
              { status: "DONE" },
              new Date(completedAt.getTime() + 1000),
            );

            const child = await tx.task.findFirstOrThrow({
              where: {
                ownerId: owner.id,
                recurrenceId: task.recurrenceId,
                occurrenceOn: "2027-02-15",
              },
            });

            expect(child.status).toBe("OPEN");

            expect(child.completedAt).toBeNull();

            expect(child.dueOn).toBe("2027-02-15");

            expect(child.reminderMode).toBe(scenario.expectedMode);

            expect(child.manualReminderAt?.toISOString() ?? null).toBe(
              scenario.expectedAt,
            );

            const reminder = await tx.reminder.findFirstOrThrow({
              where: {
                taskId: child.id,
                ownerId: owner.id,
                kind: "TASK",
              },
            });

            expect(reminder.state).toBe(scenario.expectedState);

            expect(reminder.dueAt?.toISOString() ?? null).toBe(
              scenario.expectedDueAt,
            );

            // No duplicate occurrences.
            const occurrences = await tx.task.count({
              where: {
                ownerId: owner.id,
                recurrenceId: task.recurrenceId,
              },
            });

            expect(occurrences).toBe(2);

            // The completed occurrence stays completed.
            const original = await tx.task.findUniqueOrThrow({
              where: {
                id: task.id,
              },
            });

            expect(original.status).toBe("DONE");

            expect(original.manualReminderAt?.toISOString() ?? null).toBe(
              task.manualReminderAt?.toISOString() ?? null,
            );

            // Exactly one TASK reminder per child.
            expect(
              await tx.reminder.count({
                where: {
                  taskId: child.id,
                  ownerId: owner.id,
                  kind: "TASK",
                },
              }),
            ).toBe(1);
          }

          throw rollback;
        },
        {
          timeout: 90_000,
          maxWait: 10_000,
        },
      ),
    ).rejects.toBe(rollback);
  },
  100_000,
);

it.runIf(process.env.RUN_DATABASE_TESTS === "1")(
  "PostgreSQL: recuperación acotada, refresh y silencio de recordatorios",
  async () => {
    const rollback = new Error("ROLLBACK_CATCH_UP");
    await expect(
      db.$transaction(
        async (tx) => {
          const prefs = {
            ...preferencesOf(null),
            automatic: true,
            quietEnabled: false,
          };
          const owner = await tx.user.create({
            data: {
              timezone: "America/Mexico_City",
              reminderPreferences: prefs,
            },
          });
          const account = {
            timezone: owner.timezone,
            reminderPreferences: prefs,
          };
          const createdAt = new Date("2027-01-08T12:00:00Z");
          const now = new Date("2027-01-12T18:00:00Z");
          const manual = (title: string, at: string) =>
            createManagedTask(
              tx,
              owner.id,
              taskInput.parse({ title, reminder: { mode: "AT", at } }),
              account,
              createdAt,
            );
          const follow = async (title: string, day: string) => {
            const task = await createManagedTask(
              tx,
              owner.id,
              taskInput.parse({ title }),
              account,
              createdAt,
            );
            await updateManagedTask(
              tx,
              task.id,
              owner.id,
              { followUpOn: day },
              createdAt,
            );
            return task;
          };
          const late = await manual(
            "Aviso recuperable",
            "2027-01-11T18:30:00Z",
          );
          const expired = await manual(
            "Aviso expirado",
            "2027-01-11T17:00:00Z",
          );
          const followLate = await follow(
            "Seguimiento recuperable",
            "2027-01-10",
          );
          const followExpired = await follow(
            "Seguimiento expirado",
            "2027-01-09",
          );
          const completed = await manual(
            "Aviso completado",
            "2027-01-12T14:00:00Z",
          );
          await updateManagedTask(
            tx,
            completed.id,
            owner.id,
            { status: "DONE" },
            now,
          );
          await updateManagedTask(
            tx,
            late.id,
            owner.id,
            { title: "Aviso recuperable editado" },
            now,
          );
          const past = await createManagedTask(
            tx,
            owner.id,
            taskInput.parse({ title: "Fecha antigua", dueOn: "2027-01-12" }),
            account,
            now,
          );
          await tx.pushSubscription.create({
            data: {
              ownerId: owner.id,
              endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}`,
              p256dh: "A".repeat(87),
              auth: "B".repeat(22),
            },
          });
          await tx.scheduleRefresh.upsert({
            where: { ownerId: owner.id },
            create: { ownerId: owner.id },
            update: { cursor: null },
          });
          const store = {
            scheduleRefresh: tx.scheduleRefresh,
            reminder: tx.reminder,
            pushSubscription: tx.pushSubscription,
            pushDelivery: tx.pushDelivery,
            schedulerState: tx.schedulerState,
            captureSubmission: tx.captureSubmission,
            $queryRaw: tx.$queryRaw.bind(tx),
            $executeRaw: tx.$executeRaw.bind(tx),
            $transaction: async (run: (client: typeof tx) => unknown) =>
              run(tx),
          } as unknown as typeof db;
          const send = vi.fn().mockResolvedValue({});
          const tick = (at: Date) => runReminderTick(store, send, at, owner.id);
          const row = (taskId: string, kind = "TASK") =>
            tx.reminder.findFirstOrThrow({ where: { taskId, kind } });
          // Multiple ticks allow the existing 20-second worker budget to yield.
          for (let i = 0; i < 4; i++) await tick(now);
          expect((await row(late.id)).state).toBe("SENT");
          expect((await row(followLate.id, "FOLLOW_UP")).state).toBe("SENT");
          expect((await row(expired.id)).state).toBe("CANCELLED");
          expect((await row(followExpired.id, "FOLLOW_UP")).state).toBe(
            "CANCELLED",
          );
          expect((await row(completed.id)).state).toBe("CANCELLED");
          expect((await row(past.id)).state).toBe("CANCELLED");
          expect(send).toHaveBeenCalledTimes(2);
          expect(
            send.mock.calls.map((call) => call[3]).sort((a, b) => a - b),
          ).toEqual([1800, 3600]);
          expect(
            (await tx.task.findUniqueOrThrow({ where: { id: expired.id } }))
              .status,
          ).toBe("OPEN");

          // An overdue reminder is deferred during silence without moving dueAt.
          const quietPrefs = {
            ...prefs,
            quietEnabled: true,
            quietStart: "22:00",
            quietEnd: "08:00",
          };
          await tx.user.update({
            where: { id: owner.id },
            data: { reminderPreferences: quietPrefs },
          });
          const quiet = await createManagedTask(
            tx,
            owner.id,
            taskInput.parse({
              title: "Aviso durante silencio",
              reminder: { mode: "AT", at: "2027-01-13T02:00:00Z" },
            }),
            { ...account, reminderPreferences: quietPrefs },
            now,
          );
          await tick(new Date("2027-01-13T05:00:00Z"));
          expect(await row(quiet.id)).toMatchObject({
            state: "PENDING",
            attempts: 0,
            dueAt: new Date("2027-01-13T02:00:00Z"),
            lockedUntil: new Date("2027-01-13T14:00:00Z"),
          });
          expect(send).toHaveBeenCalledTimes(2);
          await tick(new Date("2027-01-13T14:00:00Z"));
          expect((await row(quiet.id)).state).toBe("SENT");
          expect(send).toHaveBeenCalledTimes(3);
          throw rollback;
        },
        { timeout: 150_000, maxWait: 10_000 },
      ),
    ).rejects.toBe(rollback);
  },
  160_000,
);


it.runIf(process.env.RUN_DATABASE_TESTS === "1")(
  "PostgreSQL: recibos independientes, reintento parcial y cancelación durante transporte",
  async () => {
    const now = new Date("2027-02-10T18:00:00Z");
    const due = new Date(now.getTime() + 60_000);
    const at = new Date(due.getTime() + 1000);
    let ownerId: string | undefined;
    try {
      const owner = await db.user.create({ data: {
        reminderPreferences: { ...preferencesOf(null), quietEnabled: false },
      } });
      ownerId = owner.id;
      const create = (title: string, when: Date, created: Date) => db.$transaction(tx =>
        createManagedTask(tx, owner.id, taskInput.parse({ title,
          reminder: { mode: "AT", at: when.toISOString() },
        }), undefined, created), { timeout: 30_000 });
      const task = await create("QA entrega parcial", due, now);
      for (const suffix of ["a", "b"]) {
        await db.pushSubscription.create({ data: {
          ownerId: owner.id,
          endpoint: `https://fcm.googleapis.com/fcm/send/${owner.id}-${suffix}`,
          p256dh: "A".repeat(87), auth: "B".repeat(22),
        } });
      }
      const send = vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce({ statusCode: 503 }).mockResolvedValue({});
      await runReminderTick(db, send, at, owner.id);
      const row = await db.reminder.findFirstOrThrow({ where: { taskId: task.id } });
      expect(row.state).toBe("PENDING");
      expect(send).toHaveBeenCalledTimes(2);
      const receipts = await db.pushDelivery.findMany({ where: { reminderId: row.id } });
      expect(receipts.filter(r => r.acceptedAt)).toHaveLength(1);
      await runReminderTick(db, send, new Date(at.getTime() + 3 * 60_000), owner.id);
      expect(send).toHaveBeenCalledTimes(3);
      expect(send.mock.calls[2][0].endpoint).toBe(send.mock.calls[1][0].endpoint);
      expect((await db.reminder.findUniqueOrThrow({ where: { id: row.id } })).state).toBe("SENT");

      const later = new Date(at.getTime() + 10 * 60_000);
      const cancelled = await create("QA cancelación en vuelo", later, at);
      const cancelSend = vi.fn(async () => {
        // A separate real transaction must be able to lock and complete the
        // same task while the transport callback is still running.
        await db.$transaction(tx => updateManagedTask(tx, cancelled.id, owner.id,
          { status: "DONE" }, later), { timeout: 10_000, maxWait: 5_000 });
        return {} as Awaited<ReturnType<typeof import("../src/lib/push-server").sendWebPush>>;
      });
      await runReminderTick(db, cancelSend, new Date(later.getTime() + 1000), owner.id);
      expect(cancelSend).toHaveBeenCalledTimes(1);
      expect((await db.task.findUniqueOrThrow({ where: { id: cancelled.id } })).status).toBe("DONE");
      expect((await db.reminder.findFirstOrThrow({ where: { taskId: cancelled.id } })).state).toBe("CANCELLED");
    } finally {
      if (ownerId) await db.user.deleteMany({ where: { id: ownerId } });
    }
  },
  120_000,
);


it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL: aviso automático de corto plazo llega a tres suscripciones sin duplicar', async () => {
  let ownerId: string | undefined;
  try {
    const prefs = { ...preferencesOf(null), automatic: true, quietEnabled: false };
    const owner = await db.user.create({ data: { timezone: 'America/Mexico_City', reminderPreferences: prefs } }); ownerId = owner.id;
    for (let i = 0; i < 3; i++) await db.pushSubscription.create({ data: { ownerId: owner.id, endpoint: `https://fcm.googleapis.com/synthetic/${owner.id}/${i}`, p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } });
    const now = new Date('2027-01-17T19:34:00Z');
    const task = await db.$transaction(tx => createManagedTask(tx, owner.id, taskInput.parse({ title: 'QA aviso corto', plannedOn: '2027-01-17', timing: { timezone: 'America/Mexico_City', plannedTime: '13:37', reminderRequested: false, reminderLeadMinutes: 30 } }), undefined, now), { timeout: 30_000 });
    const row = await db.reminder.findUniqueOrThrow({ where: { taskId_kind: { taskId: task.id, kind: 'TASK' } } });
    expect(row.state).toBe('PENDING'); expect(row.reason).toBe('LEAD_WINDOW_PASSED'); expect(row.dueAt?.toISOString()).toBe('2027-01-17T19:37:00.000Z');
    const send = vi.fn().mockResolvedValue({});
    await runReminderTick(db, send, new Date('2027-01-17T19:37:05Z'), owner.id);
    expect(send).toHaveBeenCalledTimes(3);
    expect((await db.reminder.findUniqueOrThrow({ where: { id: row.id } })).state).toBe('SENT');
    await runReminderTick(db, send, new Date('2027-01-17T19:38:00Z'), owner.id);
    expect(send).toHaveBeenCalledTimes(3);
  } finally { if (ownerId) await db.user.deleteMany({ where: { id: ownerId } }); }
}, 90_000);


it.runIf(process.env.RUN_DATABASE_TESTS === '1')('PostgreSQL: anticipación propia se conserva en la siguiente repetición', async () => {
  let ownerId: string | undefined;
  try {
    const prefs = { ...preferencesOf(null), automatic: true, quietEnabled: false, recurringLeadEnabled: true, leadMinutes: 20 };
    const owner = await db.user.create({ data: { timezone: 'America/Mexico_City', reminderPreferences: prefs } }); ownerId = owner.id;
    const now = new Date('2027-01-17T19:00:00Z');
    const parent = await db.$transaction(tx => createManagedTask(tx, owner.id, taskInput.parse({ title: 'QA anticipación recurrente', plannedOn: '2027-01-17', timing: { timezone: 'America/Mexico_City', plannedTime: '14:00', reminderLeadMinutes: 5 }, repeat: { frequency: 'DAILY', startOn: '2027-01-17' } }), undefined, now), { timeout: 30_000 });
    expect((await db.reminder.findUniqueOrThrow({ where: { taskId_kind: { taskId: parent.id, kind: 'TASK' } } })).dueAt?.toISOString()).toBe('2027-01-17T19:55:00.000Z');
    await db.$transaction(tx => updateManagedTask(tx, parent.id, owner.id, { status: 'DONE' }, now), { timeout: 30_000 });
    const child = await db.task.findFirstOrThrow({ where: { ownerId: owner.id, recurrenceId: parent.recurrenceId, status: 'OPEN' } });
    expect((child.timing as { reminderLeadMinutes?: number }).reminderLeadMinutes).toBe(5);
    expect((await db.reminder.findUniqueOrThrow({ where: { taskId_kind: { taskId: child.id, kind: 'TASK' } } })).dueAt?.toISOString()).toBe('2027-01-18T19:55:00.000Z');
  } finally { if (ownerId) await db.user.deleteMany({ where: { id: ownerId } }); }
}, 90_000);
