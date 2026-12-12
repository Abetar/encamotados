import "server-only";
import webpush from "web-push";
import { z } from "zod";

export function pushConfiguration() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  return publicKey &&
    privateKey &&
    subject &&
    /^(?:mailto:|https:\/\/)/.test(subject)
    ? { publicKey, privateKey, subject }
    : null;
}
export const pushSubscriptionSchema = z
  .object({
    endpoint: z
      .string()
      .max(2048)
      .url()
      .refine((value) => {
        const url = new URL(value);
        return (
          url.protocol === "https:" &&
          !url.username &&
          !url.password &&
          !url.port &&
          (url.hostname === "fcm.googleapis.com" ||
            [".push.services.mozilla.com", ".notify.windows.com", ".push.apple.com"].some((host) =>
              url.hostname.endsWith(host),
            ))
        );
      }),
    keys: z
      .object({
        p256dh: z.string().regex(/^[A-Za-z0-9_-]{87}=?$/),
        auth: z.string().regex(/^[A-Za-z0-9_-]{22}={0,2}$/),
      })
      .strict(),
    label: z.string().trim().min(1).max(60).default("Navegador"),
  })
  .strict();

export async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  message: unknown,
  topic: string,
  ttlSeconds = 3600,
) {
  const config = pushConfiguration();
  if (!config) throw new Error("PUSH_NOT_CONFIGURED");
  return webpush.sendNotification(
    {
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth },
    },
    JSON.stringify(message),
    {
      vapidDetails: config,
      TTL: Math.max(0, Math.min(3600, Math.floor(ttlSeconds))),
      urgency: "normal",
      topic,
      timeout: 5000,
    },
  );
}
