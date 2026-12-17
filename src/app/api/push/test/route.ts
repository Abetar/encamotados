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
      await sendWebPush(subscription, { type: 'PUSH_TEST', expiresAt: Date.now() + 60_000 }, `test-${randomUUID().slice(0, 24)}`, 60);
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await db.pushSubscription.deleteMany({ where: { id: subscription.id, ownerId: auth.userId } });
        return Response.json({ error: 'La suscripción venció. Pulsa Activar en este dispositivo y vuelve a probar.' }, { status: 410 });
      }
      return Response.json({ error: status === 401 || status === 403 ? 'El proveedor rechazó las claves de envío. Revisa VAPID y vuelve a registrar el dispositivo.' : 'El servicio push no aceptó la prueba. Intenta de nuevo más tarde.' }, { status: 502 });
    }
    return Response.json({ ok: true, message: 'El servicio push aceptó la prueba. Comprueba si aparece en este teléfono; esto aún no verifica los avisos programados.' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: 'No pudimos completar la prueba.' }, { status: 503 }); }
}
