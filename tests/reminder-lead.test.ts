import { expect, it } from 'vitest';
import { detectReminderLead } from '../src/lib/interpretation/reminder-lead';
import { runCapture } from '../src/lib/capture-engine';
import { interpretTask } from '../src/lib/interpretation';
import { inferredTiming } from '../src/lib/timing';
import { reminderPlan } from '../src/lib/reminder-plan';
import { preferencesOf } from '../src/lib/automation';
const zone = 'America/Mexico_City', now = new Date('2026-12-17T15:00:00Z');
it.each([['avísame cinco minutos antes', 5], ['recuérdame 15 minutos antes', 15], ['notifícame media hora antes', 30], ['avísame una hora antes', 60], ['avísame cuarenta y cinco minutos antes', 45]])('detecta petición explícita %s', (text, minutes) => expect(detectReminderLead(text).minutes).toBe(minutes));
it.each(['Trabajar cinco minutos antes de comer', 'Enviar el texto “avísame cinco minutos antes”', 'No avísame cinco minutos antes', 'Avísame 99999 minutos antes', 'Avísame cinco minutos antes y avísame diez minutos antes'])('no adivina anticipación: %s', text => expect(detectReminderLead(text).minutes).toBeNull());
it('captura texto/dictado usa cinco minutos sin cambiar la hora ni crear otro pendiente', () => {
 const text = 'Mandar factura hoy a las dos de la tarde y avísame cinco minutos antes';
 for (const source of ['text', 'dictation'] as const) {
  const result = runCapture({ text, source, timezone: zone, now }); expect(result.candidates).toHaveLength(1);
  const task = result.candidates[0]; expect(task.timing).toMatchObject({ plannedTime: '14:00', reminderLeadMinutes: 5, reminderRequested: true }); expect(task.title).not.toMatch(/avisame|avísame|cinco minutos/);
  const plan = reminderPlan({ ...task, status: 'OPEN', followUpOn: null, reminderMode: 'INHERIT', manualReminderAt: null }, preferencesOf(null), zone, 'TASK', now);
  expect(plan.at?.toISOString()).toBe('2026-12-17T19:55:00.000Z');
 }
 const interpretation = interpretTask(text, zone, now); expect(inferredTiming(text, zone, interpretation)?.reminderLeadMinutes).toBe(5);
});
it('la anticipación pertenece a cada cláusula', () => {
 const result = runCapture({ text: 'Mandar factura hoy a las 14:00 y avísame cinco minutos antes; comprar pan mañana a las 18:00', source: 'dictation', timezone: zone, now });
 expect(result.candidates).toHaveLength(2); expect(result.candidates[0].timing?.reminderLeadMinutes).toBe(5); expect(result.candidates[1].timing?.reminderLeadMinutes).toBeUndefined();
});
it('global histórico no anticipa tareas sueltas; series solo con opt-in y override propio', () => {
 const task = { status: 'OPEN', dueOn: null, plannedOn: '2026-12-17', timing: { timezone: zone, plannedTime: '14:00', reminderRequested: false }, followUpOn: null, reminderMode: 'INHERIT', manualReminderAt: null };
 const prefs = { ...preferencesOf(null), automatic: true, leadMinutes: 30 };
 expect(reminderPlan(task, prefs, zone, 'TASK', now).at?.toISOString()).toBe('2026-12-17T20:00:00.000Z');
 const series = { ...task, recurrenceId: 'series' };
 expect(reminderPlan(series, prefs, zone, 'TASK', now).at?.toISOString()).toBe('2026-12-17T20:00:00.000Z');
 expect(reminderPlan(series, { ...prefs, recurringLeadEnabled: true }, zone, 'TASK', now).at?.toISOString()).toBe('2026-12-17T19:30:00.000Z');
 expect(reminderPlan({ ...series, timing: { ...series.timing, reminderLeadMinutes: 0 } }, { ...prefs, recurringLeadEnabled: true }, zone, 'TASK', now).at?.toISOString()).toBe('2026-12-17T20:00:00.000Z');
});
