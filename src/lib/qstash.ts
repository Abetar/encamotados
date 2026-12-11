
import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

const MAX_DELAY_MS = 7 * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 5000;

export type QStashConfig = {
  token: string;
  apiUrl: string;
  destination: string;
  cronSecret: string;
};

export type ExternalReminder = {
  reminderId: string;
  version: number;
  scheduledAt: Date;
};

export class QStashError extends Error {
  constructor(
    public readonly status: number,
    message = "QSTASH_REQUEST_FAILED",
  ) {
    super(message);
    this.name = "QStashError";
  }
}

export function qstashConfiguration(
  env: Record<string, string | undefined> = process.env,
): QStashConfig | null {
  if (env.EXTERNAL_SCHEDULER_ENABLED !== "true") {
    return null;
  }

  const token = env.QSTASH_TOKEN?.trim();
  const cronSecret = env.QSTASH_CALLBACK_SECRET?.trim();
  const appUrl = env.SCHEDULER_APP_URL?.trim();

  if (!token || !cronSecret || cronSecret.length < 32 || !appUrl) {
    return null;
  }

  try {
    const api = new URL(
      env.QSTASH_URL || "https://qstash.upstash.io",
    );

    const app = new URL(appUrl);

    const validApi =
      api.hostname === "qstash.upstash.io" ||
      /^qstash-[a-z0-9-]+\.upstash\.io$/.test(api.hostname);

    if (
      !validApi ||
      api.protocol !== "https:" ||
      api.username ||
      api.password ||
      api.port ||
      api.pathname !== "/" ||
      api.search ||
      api.hash ||
      app.protocol !== "https:" ||
      app.username ||
      app.password ||
      app.port ||
      app.pathname !== "/" ||
      app.search ||
      app.hash
    ) {
      return null;
    }

    return {
      token,
      apiUrl: api.origin,
      destination: new URL(
        "/api/internal/reminders/wake",
        app.origin,
      ).toString(),
      cronSecret,
    };
  } catch {
    return null;
  }
}

export function externalReminderKey(
  reminder: ExternalReminder,
) {
  return createHash("sha256")
    .update(
      JSON.stringify([
        reminder.reminderId,
        reminder.version,
        reminder.scheduledAt.toISOString(),
      ]),
    )
    .digest("hex");
}

export function canScheduleExternally(
  scheduledAt: Date,
  now = new Date(),
) {
  const delay = scheduledAt.getTime() - now.getTime();

  return (
    Number.isFinite(delay) &&
    delay >= 0 &&
    delay <= MAX_DELAY_MS
  );
}

const publishResponse = z.object({
  messageId: z.string().min(1).max(512),
});

export async function publishExternalReminder(
  config: QStashConfig,
  reminder: ExternalReminder,
  now = new Date(),
  request: typeof fetch = fetch,
): Promise<string> {
  if (
    !reminder.reminderId ||
    !Number.isSafeInteger(reminder.version) ||
    reminder.version < 1 ||
    !canScheduleExternally(reminder.scheduledAt, now)
  ) {
    throw new QStashError(400, "INVALID_EXTERNAL_SCHEDULE");
  }

  const response = await request(
    `${config.apiUrl}/v2/publish/${config.destination}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
        "Upstash-Forward-Authorization":
          `Bearer ${config.cronSecret}`,
        "Upstash-Not-Before": String(
          Math.ceil(
            reminder.scheduledAt.getTime() / 1000,
          ),
        ),
        "Upstash-Deduplication-Id":
          externalReminderKey(reminder),
        "Upstash-Retries": "2",
      },
      body: JSON.stringify({
        reminderId: reminder.reminderId,
        version: reminder.version,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "error",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new QStashError(response.status);
  }

  const parsed = publishResponse.safeParse(
    await response.json(),
  );

  if (!parsed.success) {
    throw new QStashError(
      502,
      "INVALID_QSTASH_RESPONSE",
    );
  }

  return parsed.data.messageId;
}

export async function cancelExternalReminder(
  config: QStashConfig,
  messageId: string,
  request: typeof fetch = fetch,
): Promise<void> {
  if (!messageId || messageId.length > 512) {
    throw new QStashError(400, "INVALID_MESSAGE_ID");
  }

  const response = await request(
    `${config.apiUrl}/v2/messages/${encodeURIComponent(messageId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${config.token}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: "error",
      cache: "no-store",
    },
  );

  // A missing message may already have been delivered
  // or cancelled. PostgreSQL remains authoritative.
  if (!response.ok && response.status !== 404) {
    throw new QStashError(response.status);
  }
}
