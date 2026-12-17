import { z } from 'zod';

export const civilDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => { const date = new Date(`${value}T12:00:00Z`); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value; });
export const hhmm = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const reminderPreferencesSchema = z.object({
  workStart: hhmm.default('09:00'), workEnd: hhmm.default('18:00'),
  automatic: z.boolean().default(false), recurringLeadEnabled: z.boolean().default(false), leadMinutes: z.number().int().min(0).max(10080).default(0),
  defaultTime: hhmm.default('09:00'), quietEnabled: z.boolean().default(true),
  quietStart: hhmm.default('22:00'), quietEnd: hhmm.default('08:00'), showContent: z.boolean().default(false),
}).strict().refine(value => value.workStart !== value.workEnd, 'El horario laboral necesita inicio y fin distintos').refine(value => !value.quietEnabled || value.quietStart !== value.quietEnd, 'El horario de silencio necesita inicio y fin distintos');
export type ReminderPreferences = z.infer<typeof reminderPreferencesSchema>;
export const preferencesOf = (value: unknown): ReminderPreferences => reminderPreferencesSchema.safeParse(value).data ?? reminderPreferencesSchema.parse({});
export function reminderBlockExplanation(reason: string | null) {
  const hints: Record<string, string> = {
    PASSED: 'La hora del aviso ya pasó; elige un aviso futuro',
    LEAD_WINDOW_PASSED: 'Aviso a la hora del pendiente; ya pasó la anticipación',
    NO_DEVICE: 'Activa los avisos de este dispositivo en Preferencias',
    NEEDS_DAY: 'Elige un día para el aviso', NEEDS_TIME: 'Aclara la hora del aviso: mañana/tarde o formato 24 h',
    APPROXIMATE_TIME: 'Elige una hora exacta para el aviso', INVALID_OR_AMBIGUOUS_TIME: 'Revisa la hora y la zona del aviso',
    CONDITION_REQUIRES_REVIEW: 'Elige un aviso manual para revisar esta condición',
  };
  return hints[reason ?? ''] ?? 'Revisa la configuración del aviso';
}
export const repeatSchema = z.object({ frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']), interval: z.number().int().min(1).max(365).default(1), startOn: civilDay }).strict();
export type RepeatSpec = z.infer<typeof repeatSchema>;
export const reminderChoiceSchema = z.discriminatedUnion('mode', [z.object({ mode: z.literal('AUTO') }).strict(), z.object({ mode: z.literal('OFF') }).strict(), z.object({ mode: z.literal('AT'), at: z.string().datetime({ offset: true }) }).strict(), z.object({ mode: z.literal('LOCAL'), day: civilDay, time: hhmm }).strict()]);
export type ReminderChoice = z.infer<typeof reminderChoiceSchema>;
export const seriesReminderSchema = z.object({ mode: z.enum(['MANUAL', 'OFF', 'INHERIT']), at: z.string().datetime().nullable(), anchor: civilDay });
export const repeatNames = { DAILY: 'Cada día', WEEKLY: 'Cada semana', MONTHLY: 'Cada mes', YEARLY: 'Cada año' };

// Adapter for expressions already emitted by the parser; no new semantic rules.
export function repeatSuggestion(expression: string | undefined, today: string): RepeatSpec | null {
  const text = expression?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.]+$/, '').trim();
  if (!text) return null;
  if (/^(?:cada dia|diariamente|todos los dias)$/.test(text)) return { frequency: 'DAILY', interval: 1, startOn: today };
  if (/^(?:cada semana|semanalmente)$/.test(text)) return { frequency: 'WEEKLY', interval: 1, startOn: today };
  if (/^(?:cada mes|mensualmente)$/.test(text)) return { frequency: 'MONTHLY', interval: 1, startOn: today };
  const day = text.match(/^cada (?:dia )?(\d{1,2})$/);
  if (day && +day[1] >= 1 && +day[1] <= 31) {
    // Keep the requested day as anchor, including 29–31; UI can correct start.
    const base = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
    for (let month = 0; month < 3; month++) {
      const anchor = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + month, +day[1], 12));
      if (anchor.getUTCDate() === +day[1] && anchor.toISOString().slice(0, 10) >= today) return { frequency: 'MONTHLY', interval: 1, startOn: anchor.toISOString().slice(0, 10) };
    }
  }
  const weekdays = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const weekly = text.match(/^cada (domingo|lunes|martes|miercoles|jueves|viernes|sabado)$/);
  if (weekly) { const date = new Date(`${today}T12:00:00Z`); date.setUTCDate(date.getUTCDate() + (weekdays.indexOf(weekly[1]) - date.getUTCDay() + 7) % 7); return { frequency: 'WEEKLY', interval: 1, startOn: date.toISOString().slice(0, 10) }; }
  return null;
}
