import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { db } from '@/lib/db';
import { authorizeMutation, readBody } from '@/lib/http';
import { pushConfiguration, sendWebPush } from '@/lib/push-server';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request); if (auth.error) return auth.error;
    const parsed = z.object({ subscriptionId: z.string().min(1).max(100) }).strict().safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Elige un dispositivo registrado.' }, { status: 400 });
    const subscription = await db.pushSubscription.findFirst({ where: { id: parsed.data.subscriptionId, ownerId: auth.userId } });
    if (!subscription) return Response.json({ error: 'Registra de nuevo este dispositivo.' }, { status: 404 });
    if (!pushConfiguration()) return Response.json({ error: 'Faltan las claves de envío del servidor.' }, { status: 503 });
    const key = `push-test:${auth.userId}`, start = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    const quota = await db.$queryRaw<Array<{ hits: number }>>`
      INSERT INTO "RateLimit" ("key", "windowStart", "hits") VALUES (${key}, ${start}, 1)
      ON CONFLICT ("key") DO UPDATE SET "hits" = CASE WHEN "RateLimit"."windowStart" = ${start} THEN "RateLimit"."hits" + 1 ELSE 1 END, "windowStart" = ${start} RETURNING "hits"`;
    if (quota[0].hits > 1) return Response.json({ error: 'Espera un minuto antes de repetir la prueba.' }, { status: 429, headers: { 'Retry-After': '60' } });
    try {
      await sendWebPush(subscription, { type: 'PUSH_TEST', expiresAt: Date.now() + 60_000 }, randomUUID().replace(/-/g, ''), 60);
    } catch (error) {
      const failure = error as { statusCode?: number; body?: string; code?: string };
      const status = failure.statusCode;
      let reason: unknown;
      try { reason = JSON.parse(typeof failure.body === 'string' && failure.body.length < 4096 ? failure.body : '{}').reason; } catch { /* Never expose raw provider responses. */ }
      const known: Record<string, string> = {
        BadWebPushTopic: 'Apple rechazó el identificador del envío. Actualiza la app y repite la prueba.',
        BadJwtToken: 'Apple rechazó la autenticación VAPID. Hay que revisar el contacto, las claves y la firma del servidor.',
        VapidPkHashMismatch: 'Las claves cambiaron desde que registraste este dispositivo. Desactiva los avisos aquí y vuelve a activarlos.',
        BadVapidPublicKey: 'Apple rechazó la clave pública VAPID del servidor.',
        BadWebPushRequest: 'Apple rechazó el formato cifrado del envío.',
        BadTtl: 'Apple rechazó la vigencia del envío.',
      };
      if (typeof reason === 'string' && Object.hasOwn(known, reason)) return Response.json({ error: known[reason], code: reason }, { status: 502 });
      if (status === 429) return Response.json({ error: 'El proveedor limitó temporalmente los envíos. Espera un minuto y vuelve a probar.', code: 'PROVIDER_RATE_LIMIT' }, { status: 502 });
      if (failure.code === 'ETIMEDOUT' || failure.code === 'ECONNRESET') return Response.json({ error: 'La conexión con el servicio push se interrumpió. Espera un minuto y repite la prueba.', code: 'PUSH_CONNECTION' }, { status: 502 });
      if (status === 404 || status === 410) {
        await db.pushSubscription.deleteMany({ where: { id: subscription.id, ownerId: auth.userId } });
        return Response.json({ error: 'La suscripción venció. Pulsa Activar en este dispositivo y vuelve a probar.' }, { status: 410 });
      }
      return Response.json({ error: status === 401 || status === 403 ? 'El proveedor rechazó las claves de envío. Revisa VAPID y vuelve a registrar el dispositivo.' : `El servicio push no aceptó la prueba${Number.isInteger(status) && status! >= 400 && status! <= 599 ? ` (HTTP ${status})` : ' (sin respuesta del proveedor)'}. Intenta de nuevo más tarde.`, code: Number.isInteger(status) && status! >= 400 && status! <= 599 ? `PUSH_HTTP_${status}` : 'PUSH_NETWORK' }, { status: 502 });
    }
    return Response.json({ ok: true, message: 'El servicio push aceptó la prueba. Comprueba si aparece en este teléfono; esto aún no verifica los avisos programados.' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: 'No pudimos completar la prueba.' }, { status: 503 }); }
}
