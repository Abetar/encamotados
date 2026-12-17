import "server-only";
import { createHash } from "node:crypto";
import { Temporal } from "@js-temporal/polyfill";
import type { Prisma, Task } from "@/generated/prisma";
import { taskInput } from "./tasks";
import { preferencesOf, repeatSchema, seriesReminderSchema, type ReminderChoice } from "./automation";
import { taskTimingSchema } from "./timing";
import { timingForDatabase } from "./task-data";
import { reminderPlan } from "./reminder-plan";
import {
  localInstant,
  localToday,
  nextOccurrence,
  shiftDay,
} from "./schedule-time";
type Tx = Prisma.TransactionClient;
type Account = { timezone: string; reminderPreferences: unknown };
type Input = ReturnType<typeof taskInput.parse>;
export class ScheduleError extends Error {}
export const accountForSchedule = (tx: Tx, ownerId: string) =>
  tx.user.findUniqueOrThrow({
    where: { id: ownerId },
    select: { timezone: true, reminderPreferences: true },
  });
const json = (value: unknown) =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
export const reminderScheduleKey = (
  plan: unknown,
  mode: string,
  zone: string,
) =>
  createHash("sha256")
    .update(JSON.stringify([plan, mode, zone]))
    .digest("hex");

export async function syncTaskReminders(
  tx: Tx,
  task: Task,
  account: Account,
  now = new Date(),
  fresh = false,
) {
  const prefs = preferencesOf(account.reminderPreferences);
  const timing = taskTimingSchema.safeParse(task.timing).data;
  if (
    fresh &&
    !prefs.automatic &&
    !timing?.reminderRequested &&
    task.reminderMode !== "MANUAL" &&
    !task.followUpOn
  )
    return;
  const existing = await tx.reminder.findMany({
    where: { taskId: task.id, ownerId: task.ownerId },
  });
  for (const kind of ["TASK", "FOLLOW_UP"]) {
    const old = existing.find((row) => row.kind === kind);
    const previous = old ? { at: old.dueAt, reason: old.reason } : undefined;
    let plan = reminderPlan(task, prefs, account.timezone, kind, now, false, previous);
    // Keep an existing, unchanged schedule eligible for catch-up. Never create
    // a new overdue reminder or resurrect a cancelled/failed schedule.
    if (
      plan.reason === "PASSED" &&
      old &&
      ["PENDING", "PROCESSING", "SENT"].includes(old.state)
    ) {
      const recovery = reminderPlan(
        task,
        prefs,
        account.timezone,
        kind,
        now,
        true,
        previous,
      );
      if (
        recovery.at &&
        old.dueAt?.getTime() === recovery.at.getTime() &&
        old.scheduleKey ===
          reminderScheduleKey(recovery, task.reminderMode, account.timezone)
      ) {
        plan = recovery;
      }
    }
    const wants =
      kind === "FOLLOW_UP"
        ? Boolean(task.followUpOn)
        : Boolean(
            task.reminderMode === "MANUAL" ||
            timing?.reminderRequested ||
            (prefs.automatic && (task.dueOn || task.plannedOn)),
          );
    if (!old && !wants) continue;
    const scheduleKey = reminderScheduleKey(
      plan,
      task.reminderMode,
      account.timezone,
    );
    if (
      old?.scheduleKey === scheduleKey &&
      !(old.state === "BLOCKED" && old.reason === "NO_DEVICE" && plan.at)
    )
      continue;
    const data = {
      state: plan.at
        ? "PENDING"
        : ["COMPLETED", "DISABLED", "PASSED"].includes(plan.reason ?? "")
          ? "CANCELLED"
          : "BLOCKED",
      dueAt: plan.at,
      reason: plan.reason,
      scheduleKey,
      attempts: 0,
      acceptedAt: null,
      lockedUntil: null,
      leaseToken: null,
      externalRetryAt: null,
    };
    await tx.reminder.upsert({
      where: { taskId_kind: { taskId: task.id, kind } },
      create: { taskId: task.id, ownerId: task.ownerId, kind, ...data },
      update: { ...data, version: { increment: 1 } },
    });
  }
}

function reminderFields(
  choice: ReminderChoice | undefined,
  now = new Date(),
  zone = "America/Mexico_City",
) {
  if (!choice) return {};
  if (choice.mode === "AT" || choice.mode === "LOCAL") {
    const at =
      choice.mode === "AT"
        ? new Date(choice.at)
        : localInstant(choice.day, choice.time, zone);
    if (!at)
      throw new ScheduleError(
        "Esa hora no existe o es ambigua en tu zona. Elige otra.",
      );
    if (at <= now || at.getTime() > now.getTime() + 5 * 366 * 86400_000)
      throw new ScheduleError(
        "Elige un recordatorio futuro dentro de cinco años.",
      );
    return { reminderMode: "MANUAL", manualReminderAt: at };
  }
  return {
    reminderMode: choice.mode === "OFF" ? "OFF" : "INHERIT",
    manualReminderAt: null,
  };
}

/** Preserve the explicit reminder choice and local calendar offset. */
function nextOccurrenceReminder(
  task: Pick<Task, "reminderMode" | "manualReminderAt">,
  currentOccurrence: string,
  nextOccurrenceOn: string,
  timezone: string,
) {
  if (task.reminderMode !== "MANUAL") {
    return { reminderMode: task.reminderMode, manualReminderAt: null };
  }
  if (!task.manualReminderAt) {
    return { reminderMode: "MANUAL", manualReminderAt: null };
  }
  const current = Temporal.PlainDate.from(currentOccurrence);
  const next = Temporal.PlainDate.from(nextOccurrenceOn);
  const offsetDays = current.until(next).days;
  const original = Temporal.Instant.from(
    task.manualReminderAt.toISOString(),
  ).toZonedDateTimeISO(timezone);
  const targetDay = original.toPlainDate().add({ days: offsetDays }).toString();
  const targetTime = original.toPlainTime().toString().slice(0, 5);
  return {
    reminderMode: "MANUAL",
    manualReminderAt: localInstant(targetDay, targetTime, timezone),
  };
}

export async function createManagedTask(
  tx: Tx,
  ownerId: string,
  input: Input,
  account?: Account,
  now = new Date(),
) {
  const user = account ?? (await accountForSchedule(tx, ownerId));
  const { repeat, reminder, ...fields } = input;
  let series: { id: string } | null = null;
  let dates = { dueOn: fields.dueOn, plannedOn: fields.plannedOn };
  let occurrenceOn: string | null = null;
  if (repeat) {
    const today = localToday(user.timezone, now);
    occurrenceOn =
      repeat.startOn >= today
        ? repeat.startOn
        : nextOccurrence(repeat, shiftDay(today, "2000-01-02", "2000-01-01")!);
    const template = {
      ...fields,
      plannedOn: fields.plannedOn ?? (fields.dueOn ? null : repeat.startOn),
    };
    series = await tx.recurrence.create({
      data: { ownerId, rule: json(repeat), template: json(template) },
      select: { id: true },
    });
    dates = {
      dueOn: shiftDay(template.dueOn, repeat.startOn, occurrenceOn),
      plannedOn: shiftDay(template.plannedOn, repeat.startOn, occurrenceOn),
    };
  }
  const task = await tx.task.create({
    data: {
      ...fields,
      ...dates,
      ownerId,
      ...reminderFields(reminder, now, user.timezone),
      ...(series ? { recurrenceId: series.id, occurrenceOn } : {}),
      timing: timingForDatabase(fields.timing),
    },
  });
  await syncTaskReminders(tx, task, user, now, true);
  return task;
}

export async function lockOwnedTask(tx: Tx, id: string, ownerId: string) {
  const rows = await tx.$queryRaw<
    Array<{ id: string }>
  >`SELECT "id" FROM "Task" WHERE "id" = ${id} AND "ownerId" = ${ownerId} FOR UPDATE`;
  return rows.length ? tx.task.findFirst({ where: { id, ownerId } }) : null;
}

export async function updateManagedTask(
  tx: Tx,
  id: string,
  ownerId: string,
  patch: Record<string, unknown>,
  now = new Date(),
) {
  const old = await lockOwnedTask(tx, id, ownerId);
  if (!old) return null;
  const account = await accountForSchedule(tx, ownerId);
  const { reminder, reminderScope, repeat, timing, ...fields } = patch;
  let task = await tx.task.update({
    where: { id },
    data: {
      ...fields,
      ...(timing !== undefined
        ? { timing: timingForDatabase(timing as Input["timing"]) }
        : {}),
      ...reminderFields(
        reminder as ReminderChoice | undefined,
        now,
        account.timezone,
      ),
      ...(patch.status
        ? { completedAt: patch.status === "DONE" ? now : null }
        : {}),
    },
  });
  if (Object.hasOwn(patch, "repeat")) {
    if (repeat === null && task.recurrenceId)
      await tx.recurrence.updateMany({
        where: { id: task.recurrenceId, ownerId },
        data: { active: false },
      });
    if (repeat) {
      if (old.status === "DONE")
        throw new ScheduleError(
          "Configura la repetición desde una ocurrencia abierta.",
        );
      const rule = repeatSchema.parse(repeat);
      const template = taskInput.parse({
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        dueOn: task.dueOn,
        plannedOn: task.plannedOn ?? (task.dueOn ? null : rule.startOn),
        timing: taskTimingSchema.safeParse(task.timing).data ?? null,
        estimateMinutes: task.estimateMinutes,
      });
      if (task.recurrenceId)
        await tx.recurrence.update({
          where: { id: task.recurrenceId },
          data: { rule: json(rule), active: true },
        });
      else {
        const series = await tx.recurrence.create({
          data: { ownerId, rule: json(rule), template: json(template) },
        });
        task = await tx.task.update({
          where: { id },
          data: {
            recurrenceId: series.id,
            occurrenceOn: rule.startOn,
            ...(task.plannedOn || task.dueOn
              ? {}
              : { plannedOn: rule.startOn }),
          },
        });
      }
    }
  }
  // Historical edits never rewrite the template. Future occurrences use edits to
  // the currently open occurrence, with dates expressed relative to its anchor.
  if (task.recurrenceId && old.status === "OPEN") {
    const series = await tx.recurrence.findFirst({
      where: { id: task.recurrenceId, ownerId, active: true },
    });
    if (series) {
      const rule = repeatSchema.parse(series.rule);
      const previous = typeof series.template === 'object' && series.template !== null && !Array.isArray(series.template) ? series.template : {};
      let baseline = seriesReminderSchema.safeParse(previous.reminderBaseline).data;
      if (reminder !== undefined) {
        if (reminderScope === 'ONCE') baseline ??= { mode: old.reminderMode as 'MANUAL' | 'OFF' | 'INHERIT', at: old.manualReminderAt?.toISOString() ?? null, anchor: old.occurrenceOn ?? rule.startOn };
        else baseline = undefined;
      }
      const template = taskInput.parse({
        title: task.title,
        description: task.description,
        category: task.category,
        priority: task.priority,
        dueOn: shiftDay(
          task.dueOn,
          task.occurrenceOn ?? rule.startOn,
          rule.startOn,
        ),
        plannedOn: shiftDay(
          task.plannedOn,
          task.occurrenceOn ?? rule.startOn,
          rule.startOn,
        ),
        timing: taskTimingSchema.safeParse(task.timing).data ?? null,
        estimateMinutes: task.estimateMinutes,
      });
      await tx.recurrence.update({
        where: { id: series.id },
        data: { template: json({ ...template, ...(baseline ? { reminderBaseline: baseline } : {}) }) },
      });
      if (task.status === "DONE") {
        const after = [
          localToday(account.timezone, now),
          task.occurrenceOn ?? rule.startOn,
        ]
          .sort()
          .at(-1)!;
        const next = nextOccurrence(rule, after);
        const found = await tx.task.findUnique({
          where: {
            recurrenceId_occurrenceOn: {
              recurrenceId: series.id,
              occurrenceOn: next,
            },
          },
        });
        if (!found) {
          const child = await tx.task.create({
            data: {
              title: template.title,
              description: template.description,
              priority: template.priority,
              category: template.category,
              estimateMinutes: template.estimateMinutes,
              dueOn: shiftDay(template.dueOn, rule.startOn, next),
              plannedOn: shiftDay(template.plannedOn, rule.startOn, next),
              timing: timingForDatabase(template.timing),
              ...nextOccurrenceReminder(
                baseline ? { reminderMode: baseline.mode, manualReminderAt: baseline.at ? new Date(baseline.at) : null } : task,
                baseline?.anchor ?? task.occurrenceOn ?? rule.startOn,
                next,
                account.timezone,
              ),
              ownerId,
              recurrenceId: series.id,
              occurrenceOn: next,
            },
          });
          await syncTaskReminders(tx, child, account, now, true);
        }
      }
    }
  }
  await syncTaskReminders(tx, task, account, now);
  return task;
}
