import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { z } from 'zod';
import { db } from '@/lib/db';
import { authorizeMutation, readBody } from '@/lib/http';
import { getSession } from '@/lib/auth';
import { exportWithThoughts } from '@/lib/thought-export';
const preferences = z.object({ timezone: z.string().max(100).refine(value => { try { new Intl.DateTimeFormat('es-MX', { timeZone: value }); return true; } catch { return false; } }) }).strict();
export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user.id) return Response.json({ error: 'Inicia sesión' }, { status: 401 });
    const user = await db.user.findUnique({ where: { id: session.user.id }, select: { name: true, email: true, locale: true, timezone: true, reminderPreferences: true, tasks: true, recurrences: true, reminders: { select: { taskId: true, kind: true, state: true, dueAt: true, acceptedAt: true, reason: true } }, pushSubscriptions: { select: { label: true, createdAt: true } } } });
    if (!user) return new Response(null, { status: 404 });
    return exportWithThoughts(session.user.id, user);
  } catch { return Response.json({ error: 'No pudimos exportar tus datos' }, { status: 503 }); }
}
export async function PATCH(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const parsed = preferences.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Zona horaria inválida' }, { status: 400 });
    await db.$transaction(async tx => { await tx.user.update({ where: { id: auth.userId }, data: parsed.data }); await tx.scheduleRefresh.upsert({ where: { ownerId: auth.userId! }, create: { ownerId: auth.userId! }, update: { cursor: null } }); });
    scheduleAfterMutation(auth.userId!); return Response.json({ ok: true });
  } catch { return Response.json({ error: 'No pudimos guardar tus preferencias' }, { status: 400 }); }
}
export async function DELETE(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const body = z.object({ confirmation: z.literal('ELIMINAR') }).strict().safeParse(await readBody(request));
    if (!body.success) return Response.json({ error: 'Confirma la eliminación' }, { status: 400 });
    await db.$transaction([db.rateLimit.deleteMany({ where: { key: `write:${auth.userId}` } }), db.user.delete({ where: { id: auth.userId } })]);
    return new Response(null, { status: 204 });
  } catch { return Response.json({ error: 'No pudimos eliminar tu cuenta' }, { status: 503 }); }
}
