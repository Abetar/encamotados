import { describe, it, expect } from 'vitest';
import { detectTime } from '../src/lib/interpretation/times';
import { runCapture } from '../src/lib/capture-engine';
import { preferencesOf } from '../src/lib/automation';
import { reminderPlan } from '../src/lib/reminder-plan';
const day = { workStart: '09:00', workEnd: '18:00' };
describe('horas sugeridas por contexto laboral', () => {
  it.each(['Mandar una factura a las dos', 'Enviar cotización a las 2', 'Reunión con cliente a las dos'])('sugiere tarde: %s', text => {
    expect(detectTime(text, day)).toMatchObject({ time: '14:00', suggested: true, ambiguous: false });
  });
  it.each(['Tomar medicina a las dos', 'Hacer la despensa a las dos', 'Factura y medicina a las dos'])('conserva ambigüedad: %s', text => {
    expect(detectTime(text, day)).toMatchObject({ time: null, ambiguous: true });
  });
  it('respeta horas explícitas y minutos', () => {
    expect(detectTime('Enviar factura a las dos de la mañana', day)).toMatchObject({ time: '02:00', ambiguous: false });
    expect(detectTime('Enviar factura a las 02:00', day).time).toBe('02:00');
    expect(detectTime('Enviar factura a las dos y media', day).time).toBe('14:30');
  });
  it('usa turno nocturno y no decide si ambas o ninguna encajan', () => {
    expect(detectTime('Enviar factura a las dos', { workStart: '22:00', workEnd: '06:00' }).time).toBe('02:00');
    expect(detectTime('Enviar factura a las dos', { workStart: '01:00', workEnd: '18:00' }).ambiguous).toBe(true);
    expect(detectTime('Enviar factura a las ocho', day).ambiguous).toBe(true);
    expect(detectTime('Enviar factura a las dos y a las tres', day).ambiguous).toBe(true);
  });
  it('exige revisión en texto, conserva zona y permite programar tras confirmar', () => {
    const now = new Date('2026-12-12T12:00:00Z');
    const result = runCapture({ source: 'text', text: 'Mandar una factura hoy a las dos', timezone: 'America/Mexico_City', now, workSchedule: day });
    expect(result.requiresReview).toBe(true);
    const task = result.candidates[0];
    expect(task.timing).toMatchObject({ plannedTime: '14:00', timeSuggested: true, timezone: 'America/Mexico_City' });
    expect(task.warnings.join(' ')).toContain('hora sugerida');
    const plan = reminderPlan({ ...task, status: 'OPEN', followUpOn: null, reminderMode: 'AUTO', manualReminderAt: null }, { ...preferencesOf(null), automatic: true }, 'America/Mexico_City', 'TASK', now);
    expect(plan.at?.toISOString()).toBe('2026-12-12T20:00:00.000Z');
  });
});
