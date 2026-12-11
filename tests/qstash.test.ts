
import { describe, expect, it, vi } from "vitest";
import {
  qstashConfiguration,
  canScheduleExternally,
  externalReminderKey,
  publishExternalReminder,
  cancelExternalReminder,
  QStashError,
  type QStashConfig,
} from "../src/lib/qstash";

const now = new Date("2027-01-10T12:00:00Z");

const config: QStashConfig = {
  token: "synthetic-token",
  apiUrl: "https://qstash.upstash.io",
  destination:
    "https://encamotados.example/api/internal/reminders/wake",
  cronSecret: "A".repeat(48),
};

const env = {
  EXTERNAL_SCHEDULER_ENABLED: "true",
  QSTASH_TOKEN: config.token,
  QSTASH_CALLBACK_SECRET: config.cronSecret,
  SCHEDULER_APP_URL: "https://encamotados.example",
};

const reminder = {
  reminderId: "synthetic-reminder",
  version: 1,
  scheduledAt: new Date(
    "2027-01-10T13:00:00Z",
  ),
};

describe("QStash configuration", () => {
  it("is disabled by default", () => {
    expect(qstashConfiguration({})).toBeNull();
  });

  it("requires explicit activation", () => {
    expect(
      qstashConfiguration({
        ...env,
        EXTERNAL_SCHEDULER_ENABLED: "false",
      }),
    ).toBeNull();
  });

  it("accepts valid configuration", () => {
    expect(qstashConfiguration(env)).toEqual(config);
  });

  it("rejects incomplete credentials", () => {
    expect(
      qstashConfiguration({
        ...env,
        QSTASH_TOKEN: "",
      }),
    ).toBeNull();

    expect(
      qstashConfiguration({
        ...env,
        QSTASH_CALLBACK_SECRET: "short",
      }),
    ).toBeNull();
  });

  it.each([
    "http://qstash.upstash.io",
    "https://localhost",
    "https://qstash.upstash.io.evil.example",
    "https://qstash.upstash.io:8443",
    "https://user:pass@qstash.upstash.io",
  ])("rejects unsafe provider URL: %s", (url) => {
    expect(
      qstashConfiguration({
        ...env,
        QSTASH_URL: url,
      }),
    ).toBeNull();
  });

  it("rejects an insecure application URL", () => {
    expect(
      qstashConfiguration({
        ...env,
        SCHEDULER_APP_URL:
          "http://encamotados.example",
      }),
    ).toBeNull();
  });
});

describe("External scheduling window", () => {
  it("accepts a future reminder", () => {
    expect(
      canScheduleExternally(reminder.scheduledAt, now),
    ).toBe(true);
  });

  it("rejects past reminders", () => {
    expect(
      canScheduleExternally(
        new Date(now.getTime() - 1000),
        now,
      ),
    ).toBe(false);
  });

  it("accepts the seven-day boundary", () => {
    expect(
      canScheduleExternally(
        new Date(now.getTime() + 7 * 86400_000),
        now,
      ),
    ).toBe(true);
  });

  it("rejects reminders outside the horizon", () => {
    expect(
      canScheduleExternally(
        new Date(now.getTime() + 8 * 86400_000),
        now,
      ),
    ).toBe(false);
  });

  it("rejects invalid dates", () => {
    expect(
      canScheduleExternally(new Date(NaN), now),
    ).toBe(false);
  });
});

describe("External deduplication", () => {
  it("generates stable identifiers", () => {
    expect(externalReminderKey(reminder)).toBe(
      externalReminderKey({ ...reminder }),
    );
  });

  it("changes the identifier for a new version", () => {
    expect(externalReminderKey(reminder)).not.toBe(
      externalReminderKey({
        ...reminder,
        version: 2,
      }),
    );
  });

  it("changes the identifier for a new schedule", () => {
    expect(externalReminderKey(reminder)).not.toBe(
      externalReminderKey({
        ...reminder,
        scheduledAt: new Date(
          reminder.scheduledAt.getTime() + 60_000,
        ),
      }),
    );
  });
});

describe("QStash HTTP client", () => {
  it("publishes only opaque reminder information", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        messageId: "msg-synthetic",
      }),
    );

    const result = await publishExternalReminder(
      config,
      reminder,
      now,
      request,
    );

    expect(result).toBe("msg-synthetic");

    expect(request).toHaveBeenCalledTimes(1);

    const [url, options] = request.mock.calls[0];

    expect(url).toBe(
      `${config.apiUrl}/v2/publish/${config.destination}`,
    );

    const headers = new Headers(options?.headers);

    expect(headers.get("Authorization")).toBe(
      `Bearer ${config.token}`,
    );

    expect(
      headers.get("Upstash-Forward-Authorization"),
    ).toBe(`Bearer ${config.cronSecret}`);

    expect(
      headers.get("Upstash-Not-Before"),
    ).toBe(
      String(
        Math.ceil(
          reminder.scheduledAt.getTime() / 1000,
        ),
      ),
    );

    expect(
      headers.get("Upstash-Deduplication-Id"),
    ).toBe(externalReminderKey(reminder));

    expect(
      JSON.parse(String(options?.body)),
    ).toEqual({
      reminderId: reminder.reminderId,
      version: reminder.version,
    });
  });

  it("accepts deduplicated responses", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json(
        { messageId: "msg-existing" },
        { status: 202 },
      ),
    );

    await expect(
      publishExternalReminder(
        config,
        reminder,
        now,
        request,
      ),
    ).resolves.toBe("msg-existing");
  });

  it("rejects invalid provider responses", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ unexpected: true }),
    );

    await expect(
      publishExternalReminder(
        config,
        reminder,
        now,
        request,
      ),
    ).rejects.toMatchObject({
      status: 502,
    });
  });

  it.each([401, 429, 503])(
    "reports HTTP errors without credentials: %s",
    async (status) => {
      const request = vi.fn<typeof fetch>().mockResolvedValue(
        new Response(null, { status }),
      );

      await expect(
        publishExternalReminder(
          config,
          reminder,
          now,
          request,
        ),
      ).rejects.toMatchObject({
        name: "QStashError",
        status,
        message: "QSTASH_REQUEST_FAILED",
      });
    },
  );

  it("does not publish schedules outside the horizon", async () => {
    const request = vi.fn<typeof fetch>();

    await expect(
      publishExternalReminder(
        config,
        {
          ...reminder,
          scheduledAt: new Date(
            now.getTime() + 8 * 86400_000,
          ),
        },
        now,
        request,
      ),
    ).rejects.toBeInstanceOf(QStashError);

    expect(request).not.toHaveBeenCalled();
  });

  it("cancels a scheduled message", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    await cancelExternalReminder(
      config,
      "msg-synthetic",
      request,
    );

    expect(request).toHaveBeenCalledWith(
      `${config.apiUrl}/v2/messages/msg-synthetic`,
      expect.objectContaining({
        method: "DELETE",
      }),
    );
  });

  it("accepts cancellation of missing messages", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 404 }),
    );

    await expect(
      cancelExternalReminder(
        config,
        "msg-missing",
        request,
      ),
    ).resolves.toBeUndefined();
  });

  it("reports cancellation failures", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 503 }),
    );

    await expect(
      cancelExternalReminder(
        config,
        "msg-synthetic",
        request,
      ),
    ).rejects.toMatchObject({
      status: 503,
    });
  });
});
