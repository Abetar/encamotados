import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { z } from 'zod';
import { db } from '@/lib/db';
import { authorizeMutation, readBody } from '@/lib/http';
import { pushSubscriptionSchema, pushConfiguration } from '@/lib/push-server';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request); if (auth.error) return auth.error;
    if (!pushConfiguration()) return Response.json({ error: 'Los envíos necesitan configuración del servidor.' }, { status: 503 });
    const parsed = pushSubscriptionSchema.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Suscripción no válida' }, { status: 400 });
    const { endpoint, keys, label } = parsed.data;
    if (Buffer.from(keys.p256dh, 'base64url').length !== 65 || Buffer.from(keys.auth, 'base64url').length !== 16) return Response.json({ error: 'Claves no válidas' }, { status: 400 });
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${auth.userId!} FOR UPDATE`;
      const old = await tx.pushSubscription.findUnique({ where: { endpoint } });
      if (old && old.ownerId !== auth.userId) return 409;
      if (!old && await tx.pushSubscription.count({ where: { ownerId: auth.userId } }) >= 5) return 409;
      await tx.pushSubscription.upsert({ where: { endpoint }, create: { ownerId: auth.userId!, endpoint, ...keys, label }, update: { ...keys, label } });
      await tx.scheduleRefresh.upsert({ where: { ownerId: auth.userId! }, create: { ownerId: auth.userId! }, update: { cursor: null } });
      return 200;
    });
    if (result === 200) scheduleAfterMutation(auth.userId!); return result === 200 ? Response.json({ ok: true }) : Response.json({ error: 'Revoca dispositivos antiguos o desactiva esta suscripción antes de cambiar de cuenta.' }, { status: result });
  } catch { return Response.json({ error: 'No pudimos registrar el dispositivo' }, { status: 503 }); }
}
export async function DELETE(request: Request) {
  try {
    const auth = await authorizeMutation(request); if (auth.error) return auth.error;
    const parsed = z.union([z.object({ endpoint: z.string().max(2048) }).strict(), z.object({ id: z.string().max(100) }).strict()]).safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Dispositivo no válido' }, { status: 400 });
    await db.pushSubscription.deleteMany({ where: { ownerId: auth.userId, ...parsed.data } });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: 'No pudimos revocar el dispositivo' }, { status: 503 }); }
}
