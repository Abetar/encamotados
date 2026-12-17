import { describe, expect, it } from "vitest";
import {
  preferencesOf,
  repeatSchema,
  repeatSuggestion,
  reminderPreferencesSchema,
} from "../src/lib/automation";
import {
  localInstant,
  nextOccurrence,
  outsideQuiet,
} from "../src/lib/schedule-time";
import {
  reminderPlan,
  reminderDeliveryStatus,
  type Schedulable,
} from "../src/lib/reminder-plan";
import { pushSubscriptionSchema } from "../src/lib/push-server";
const zone = "America/Mexico_City";
const now = new Date("2026-12-05T12:00:00Z");
const task: Schedulable = {
  title: "Pagar internet",
  status: "OPEN",
  dueOn: "2026-12-06",
  plannedOn: null,
  timing: { timezone: zone, dueTime: "17:00", reminderLeadMinutes: 30 },
  followUpOn: null,
  reminderMode: "INHERIT",
  manualReminderAt: null,
};
const enabled = { ...preferencesOf(null), automatic: true };
describe("programación independiente del parser", () => {
  it("no activa avisos por defecto y un título sin fecha sigue válido", () => {
    expect(
      reminderPlan(task, preferencesOf(null), zone, "TASK", now).reason,
    ).toBe("DISABLED");
    expect(
      reminderPlan({ ...task, dueOn: null }, enabled, zone, "TASK", now).reason,
    ).toBe("NEEDS_DAY");
  });
  it("distingue hora de tarea y aviso con anticipación", () =>
    expect(
      reminderPlan(task, enabled, zone, "TASK", now).at?.toISOString(),
    ).toBe("2026-12-06T22:30:00.000Z"));
  it("usa hora preferida solo si no hay reloj ambiguo", () => {
    expect(
      reminderPlan(
        { ...task, timing: null },
        enabled,
        zone,
        "TASK",
        now,
      ).at?.toISOString(),
    ).toBe("2026-12-06T15:00:00.000Z");
    expect(
      reminderPlan(
        { ...task, title: "Pagar antes de las seis", timing: null },
        enabled,
        zone,
        "TASK",
        now,
      ).reason,
    ).toBe("NEEDS_TIME");
  });
  it("no transforma aproximación o condición en una hora automática precisa", () => {
    expect(
      reminderPlan(
        {
          ...task,
          timing: {
            timezone: zone,
            dueTime: "17:00",
            dueTimeApproximate: true,
          },
        },
        enabled,
        zone,
        "TASK",
        now,
      ).reason,
    ).toBe("APPROXIMATE_TIME");
    expect(
      reminderPlan(
        { ...task, timing: { timezone: zone, condition: "Si me depositan" } },
        enabled,
        zone,
        "TASK",
        now,
      ).reason,
    ).toContain("CONDITION");
  });
  it("decisión manual gana, quitar y completar cancelan", () => {
    const manual = {
      ...task,
      reminderMode: "MANUAL",
      manualReminderAt: new Date("2026-12-06T20:00:00Z"),
    };
    expect(reminderPlan(manual, enabled, zone, "TASK", now).at).toEqual(
      manual.manualReminderAt,
    );
    expect(
      reminderPlan(
        { ...manual, reminderMode: "OFF" },
        enabled,
        zone,
        "TASK",
        now,
      ).at,
    ).toBeNull();
    expect(
      reminderPlan({ ...manual, status: "DONE" }, enabled, zone, "TASK", now)
        .at,
    ).toBeNull();
  });
  it("seguimiento usa su propio día y hora sin anticipación de vencimiento", () =>
    expect(
      reminderPlan(
        { ...task, followUpOn: "2026-12-08" },
        enabled,
        zone,
        "FOLLOW_UP",
        now,
      ).at?.toISOString(),
    ).toBe("2026-12-08T15:00:00.000Z"));
  it("no reactiva vencidos; catch-up del ejecutor es acotado", () => {
    const manual = {
      ...task,
      reminderMode: "MANUAL",
      manualReminderAt: new Date(now.getTime() - 10 * 60_000),
    };
    const noQuiet = { ...enabled, quietEnabled: false };
    expect(reminderPlan(manual, noQuiet, zone, "TASK", now).at).toBeNull();
    expect(
      reminderPlan(manual, noQuiet, zone, "TASK", now, true).at,
    ).not.toBeNull();
    expect(
      reminderPlan(
        { ...manual, manualReminderAt: new Date(now.getTime() - 2 * 3600_000) },
        noQuiet,
        zone,
        "TASK",
        now,
        true,
      ).at,
    ).not.toBeNull();
    expect(
      reminderPlan(
        {
          ...manual,
          manualReminderAt: new Date(now.getTime() - 24 * 3600_000),
        },
        noQuiet,
        zone,
        "TASK",
        now,
        true,
      ).reason,
    ).toBe("PASSED");
  });
  it("rechaza horas DST inexistentes y ambiguas", () => {
    expect(localInstant("2027-03-14", "02:30", "America/New_York")).toBeNull();
    expect(localInstant("2027-11-07", "01:30", "America/New_York")).toBeNull();
  });
  it("silencio nocturno y diurno se calculan en zona de usuario", () => {
    expect(
      outsideQuiet(
        new Date("2026-12-06T05:00:00Z"),
        zone,
        enabled,
      )?.toISOString(),
    ).toBe("2026-12-06T14:00:00.000Z");
    expect(
      outsideQuiet(new Date("2026-12-06T19:00:00Z"), zone, {
        ...enabled,
        quietStart: "12:00",
        quietEnd: "14:00",
      })?.toISOString(),
    ).toBe("2026-12-06T20:00:00.000Z");
    expect(
      reminderPreferencesSchema.safeParse({
        quietStart: "09:00",
        quietEnd: "09:00",
      }).success,
    ).toBe(false);
  });
  it.each([
    ["MONTHLY", "2027-01-31", "2027-01-31", "2027-02-28"],
    ["MONTHLY", "2027-01-31", "2027-02-28", "2027-03-31"],
    ["YEARLY", "2024-02-29", "2027-03-01", "2028-02-29"],
    ["WEEKLY", "2026-12-05", "2027-01-01", "2027-01-02"],
    ["DAILY", "2020-01-01", "2026-12-05", "2026-12-06"],
  ])(
    "recurrencia %s conserva ancla y omite atrasos",
    (frequency, startOn, after, expected) =>
      expect(
        nextOccurrence(repeatSchema.parse({ frequency, startOn }), after),
      ).toBe(expected),
  );
  it("solo adapta expresiones existentes compatibles, sin inventar una regla", () => {
    expect(repeatSuggestion("cada día 15", "2026-12-05")?.startOn).toBe(
      "2026-12-15",
    );
    expect(repeatSuggestion("cada sábado", "2026-12-05")?.startOn).toBe(
      "2026-12-05",
    );
    expect(repeatSuggestion("cada que pueda", "2026-12-05")).toBeNull();
  });
  it.each([
    "http://localhost/push",
    "https://127.0.0.1/push",
    "https://fcm.googleapis.com.evil.example/push",
    "https://fcm.googleapis.com:8443/push",
    "https://user:pass@fcm.googleapis.com/push",
  ])("bloquea SSRF/destinos ajenos: %s", (endpoint) =>
    expect(
      pushSubscriptionSchema.safeParse({
        endpoint,
        keys: { p256dh: "A".repeat(87), auth: "B".repeat(22) },
      }).success,
    ).toBe(false),
  );
});

describe("recuperación de recordatorios", () => {
  it.each([
    ["TASK", 0, "NORMAL"],
    ["TASK", 15, "NORMAL"],
    ["TASK", 16, "LATE"],
    ["TASK", 1439, "LATE"],
    ["TASK", 1440, "EXPIRED"],
    ["FOLLOW_UP", 1440, "LATE"],
    ["FOLLOW_UP", 4319, "LATE"],
    ["FOLLOW_UP", 4320, "EXPIRED"],
    ["TASK", -1, "FUTURE"],
  ] as const)(
    "clasifica %s con %i minutos de atraso",
    (kind, minutes, expected) => {
      expect(
        reminderDeliveryStatus(
          new Date(now.getTime() - minutes * 60_000),
          kind,
          now,
        ),
      ).toBe(expected);
    },
  );
  it("recupera seguimientos durante 72 horas sin reactivar fechas pasadas en edición normal", () => {
    const follow = { ...task, followUpOn: "2026-12-02" };
    const prefs = { ...enabled, quietEnabled: false };
    expect(reminderPlan(follow, prefs, zone, "FOLLOW_UP", now).reason).toBe(
      "PASSED",
    );
    expect(
      reminderPlan(
        follow,
        prefs,
        zone,
        "FOLLOW_UP",
        now,
        true,
      ).at?.toISOString(),
    ).toBe("2026-12-02T15:00:00.000Z");
    expect(
      reminderPlan(
        follow,
        prefs,
        zone,
        "FOLLOW_UP",
        new Date("2026-12-05T15:00:00Z"),
        true,
      ).reason,
    ).toBe("PASSED");
    expect(
      reminderPlan(
        { ...follow, status: "DONE" },
        prefs,
        zone,
        "FOLLOW_UP",
        now,
        true,
      ).reason,
    ).toBe("COMPLETED");
  });
});
