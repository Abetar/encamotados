import { expect, it } from 'vitest';
import { reminderPlan } from '../src/lib/reminder-plan';
import { preferencesOf } from '../src/lib/automation';
const zone = 'America/Mexico_City', prefs = { ...preferencesOf(null), automatic: true, quietEnabled: false };
const task = { status: 'OPEN', dueOn: null, plannedOn: '2026-12-17', timing: { timezone: zone, plannedTime: '13:37', reminderRequested: false, reminderLeadMinutes: 30 }, followUpOn: null, reminderMode: 'INHERIT', manualReminderAt: null };
it('creado13:34 para13:37 no se cancela por anticipación30min', () => {
 const plan = reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z'));
 expect(plan.at?.toISOString()).toBe('2026-12-17T19:37:00.000Z'); expect(plan.reason).toBe('LEAD_WINDOW_PASSED');
});
it('mantiene fallback en callback/reintento incluso si cambió reason por error de transporte', () => {
 const previous = { at: new Date('2026-12-17T19:37:00Z'), reason: 'TRANSPORT_ERROR' };
 const plan = reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:37:05Z'), true, previous);
 expect(plan.at).toEqual(previous.at); expect(plan.reason).toBe('LEAD_WINDOW_PASSED');
});
it('no desplaza un aviso previo vencido a la hora del pendiente', () => {
 const previous = { at: new Date('2026-12-17T19:07:00Z'), reason: null };
 expect(reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z'), false, previous).reason).toBe('PASSED');
 expect(reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z'), true, previous).at).toEqual(previous.at);
});
it('con tiempo suficiente conserva anticipo y no cambia avisos manuales', () => {
 expect(reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T18:30:00Z')).at?.toISOString()).toBe('2026-12-17T19:07:00.000Z');
 const at = new Date('2026-12-17T19:36:00Z'); expect(reminderPlan({ ...task, reminderMode: 'MANUAL', manualReminderAt: at }, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z')).at).toEqual(at);
});
it('no rescata tareas ya pasadas ni avisos desactivados', () => {
 expect(reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:38:00Z')).reason).toBe('PASSED');
 expect(reminderPlan({ ...task, reminderMode: 'OFF' }, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z')).reason).toBe('DISABLED');
});

it('no revive avisos cancelados al reabrir una tarea con anticipo ya vencido', () => {
 const previous = { at: null, reason: 'COMPLETED' };
 expect(reminderPlan(task, prefs, zone, 'TASK', new Date('2026-12-17T19:34:00Z'), false, previous).reason).toBe('PASSED');
});
