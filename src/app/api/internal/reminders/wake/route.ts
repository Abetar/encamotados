import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { readBody } from '@/lib/http';
import { runReminderTick } from '@/lib/reminder-worker';
import { reconcileReminderSchedules } from '@/lib/reminder-scheduler';
import { pushConfiguration } from '@/lib/push-server';
export const runtime = 'nodejs';
export const maxDuration = 120;
export async function POST(request: Request) {
  const secret = process.env.QSTASH_CALLBACK_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ''}`), actual = Buffer.from(request.headers.get('authorization') ?? '');
  if (!secret || secret.length < 32 || actual.length !== expected.length || !timingSafeEqual(actual, expected)) return new Response(null, { status: 401 });
  if (process.env.REMINDER_RUNNER_ENABLED !== 'true' || !pushConfiguration()) return new Response(null, { status: 503 });
  try {
    const input = z.object({ reminderId: z.string().min(1).max(100), version: z.number().int().positive() }).strict().safeParse(await readBody(request));
    if (!input.success) return new Response(null, { status: 400 });
    const row = await db.reminder.findFirst({ where: { id: input.data.reminderId, version: input.data.version, state: { in: ['PENDING', 'PROCESSING'] } }, select: { ownerId: true } });
    if (!row) return new Response(null, { status: 204 });
    await runReminderTick(db, undefined, new Date(), row.ownerId, input.data);
    const result = await reconcileReminderSchedules(db, undefined, row.ownerId);
    // Provider retries a transient reconciliation failure. Delivery receipts prevent resending.
    return Response.json({ ok: true }, { status: result.failed ? 503 : 200, headers: { 'Cache-Control': 'no-store' } });
  } catch { return new Response(null, { status: 503 }); }
}
