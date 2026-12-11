import { timingSafeEqual } from 'node:crypto';
import { runReminderTick } from '@/lib/reminder-worker';
import { pushConfiguration } from '@/lib/push-server';
import { reconcileReminderSchedules } from '@/lib/reminder-scheduler';
export const runtime = 'nodejs';
export const maxDuration = 120;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ''}`), actual = Buffer.from(request.headers.get('authorization') ?? '');
  if (!secret || secret.length < 32 || expected.length !== actual.length || !timingSafeEqual(expected, actual)) return Response.json({ error: 'No autorizado' }, { status: 401 });
  if (!pushConfiguration() || process.env.REMINDER_RUNNER_ENABLED !== 'true') return Response.json({ error: 'Ejecutor/envíos sin configurar' }, { status: 503 });
  try { const worker = await runReminderTick(); const scheduler = await reconcileReminderSchedules(); return Response.json({ ...worker, scheduler }, { status: scheduler.failed ? 503 : 200, headers: { 'Cache-Control': 'no-store' } }); }
  catch { return Response.json({ error: 'La ejecución no terminó; se reintentará con leases persistentes.' }, { status: 503 }); }
}
export const POST = GET;
