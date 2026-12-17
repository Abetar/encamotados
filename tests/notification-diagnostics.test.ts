import { beforeEach, expect, it, vi } from 'vitest';
import { pushSubscriptionSchema } from '../src/lib/push-server';
import { runCapture } from '../src/lib/capture-engine';
import { reminderPlan } from '../src/lib/reminder-plan';
import { preferencesOf } from '../src/lib/automation';
const mocks = vi.hoisted(() => ({ session: vi.fn(), user: vi.fn() }));
vi.mock('../src/lib/auth', () => ({ getSession: mocks.session }));
vi.mock('../src/lib/db', () => ({ db: { user: { findUniqueOrThrow: mocks.user } } }));
import { GET } from '../src/app/api/notifications/settings/route';
beforeEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); mocks.session.mockResolvedValue({ user: { id: 'owner' } }); });
it('acepta endpoints HTTPS de Apple para iPhone/Safari', () => {
  expect(pushSubscriptionSchema.safeParse({ endpoint: 'https://web.push.apple.com/synthetic', keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } }).success).toBe(true);
});
it.each(['https://web.push.apple.com.evil.example/p', 'https://evilpush.apple.com/p', 'http://web.push.apple.com/p', 'https://web.push.apple.com:8443/p'])('no abre SSRF por permitir Apple: %s', endpoint => {
  expect(pushSubscriptionSchema.safeParse({ endpoint, keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) } }).success).toBe(false);
});
it('diagnóstico filtra propietario y expone fingerprint, no endpoint ni claves', async () => {
  vi.stubEnv('REMINDER_RUNNER_ENABLED', 'false'); vi.stubEnv('EXTERNAL_SCHEDULER_ENABLED', 'false');
  mocks.user.mockResolvedValue({ reminderPreferences: null, pushSubscriptions: [{ id: 'd', label: 'iPhone', createdAt: new Date(), endpoint: 'https://web.push.apple.com/private-device' }] });
  const response = await GET(); const body = await response.json();
  expect(mocks.user.mock.calls[0][0].where).toEqual({ id: 'owner' });
  expect(body.runnerConfigured).toBe(false); expect(body.scheduler).toEqual({ enabled: false, configured: false });
  expect(body.devices[0].fingerprint).toMatch(/^[a-f0-9]{64}$/); expect(JSON.stringify(body)).not.toContain('private-device');
});
it.each([['Pagar internet antes de las 2 el día de hoy', 'NEEDS_TIME'], ['Pagar internet hoy antes de las 14:00', null]])('captura y aviso: %s', (text, reason) => {
  const now = new Date('2026-12-12T14:00:00Z'), zone = 'America/Mexico_City';
  const candidate = runCapture({ source: 'dictation', text, timezone: zone, now }).candidates[0];
  const plan = reminderPlan({ ...candidate, status: 'OPEN', followUpOn: null, reminderMode: 'INHERIT', manualReminderAt: null }, { ...preferencesOf(null), automatic: true, quietEnabled: false }, zone, 'TASK', now);
  expect(plan.reason).toBe(reason); if (!reason) expect(plan.at?.toISOString()).toBe('2026-12-12T19:30:00.000Z');
});

it('fecha límite no activa aviso sin consentimiento; solicitud explícita sí lo programa', () => {
 const now = new Date('2026-12-17T15:00:00Z'), zone = 'America/Mexico_City';
 const candidate = runCapture({ source: 'dictation', text: 'Cobrar al cliente hoy antes de las dos', timezone: zone, now }).candidates[0];
 const task = { ...candidate, status: 'OPEN', followUpOn: null, reminderMode: 'INHERIT', manualReminderAt: null };
 expect(candidate.timing?.dueTime).toBe('14:00');
 expect(reminderPlan(task, preferencesOf(null), zone, 'TASK', now).reason).toBe('DISABLED');
 const enabled = { ...task, timing: { ...task.timing!, reminderRequested: true } };
 expect(reminderPlan(enabled, preferencesOf(null), zone, 'TASK', now).at?.toISOString()).toBe('2026-12-17T19:30:00.000Z');
});
