import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { authorizeMutation, readBody } from '@/lib/http';
import { preferencesOf, reminderPreferencesSchema } from '@/lib/automation';
import { pushConfiguration } from '@/lib/push-server';
import { qstashConfiguration } from '@/lib/qstash';
import { createHash } from 'node:crypto';
export async function GET() { try {
  const session = await getSession();
  if (!session?.user.id) return Response.json({ error: 'Inicia sesión' }, { status: 401 });
  const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { reminderPreferences: true, pushSubscriptions: { select: { id: true, label: true, createdAt: true, endpoint: true } } } });
  const devices = user.pushSubscriptions.map(({ endpoint, ...device }) => ({ ...device, fingerprint: createHash('sha256').update(endpoint).digest('hex') }));
  return Response.json({ preferences: preferencesOf(user.reminderPreferences), devices, publicKey: pushConfiguration()?.publicKey ?? null, runnerConfigured: process.env.REMINDER_RUNNER_ENABLED === 'true', scheduler: { enabled: process.env.EXTERNAL_SCHEDULER_ENABLED === 'true', configured: Boolean(qstashConfiguration()) } }, { headers: { 'Cache-Control': 'no-store' } });
} catch { return Response.json({ error: 'No pudimos cargar los avisos' }, { status: 503 }); } }
export async function PATCH(request: Request) {
  try {
    const auth = await authorizeMutation(request); if (auth.error) return auth.error;
    const parsed = reminderPreferencesSchema.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Revisa los horarios y preferencias' }, { status: 400 });
    await db.$transaction(async tx => { await tx.user.update({ where: { id: auth.userId }, data: { reminderPreferences: parsed.data } }); await tx.scheduleRefresh.upsert({ where: { ownerId: auth.userId! }, create: { ownerId: auth.userId! }, update: { cursor: null } }); });
    scheduleAfterMutation(auth.userId!); return Response.json({ ok: true });
  } catch { return Response.json({ error: 'No pudimos guardar preferencias' }, { status: 503 }); }
}
