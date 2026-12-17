import { z } from 'zod';
import type { Interpretation } from './interpretation';

export const clockTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const taskTimingSchema = z.object({
  timezone: z.string().max(100).refine(value => { try { new Intl.DateTimeFormat('es-MX', { timeZone: value }); return true; } catch { return false; } }),
  dueTime: clockTime.nullable().optional(),
  plannedTime: clockTime.nullable().optional(),
  dueTimeApproximate: z.boolean().optional(),
  plannedTimeApproximate: z.boolean().optional(),
  timeSuggested: z.boolean().optional(),
  timeNeedsClarification: z.boolean().optional(),
  dueRelation: z.enum(['AT', 'BEFORE']).optional(),
  reminderLeadMinutes: z.number().int().min(0).max(10080).optional(),
  reminderRequested: z.boolean().default(false),
  condition: z.string().trim().max(1000).optional(),
  recurrenceText: z.string().trim().max(200).optional(),
}).strict();
export type TaskTiming = z.infer<typeof taskTimingSchema>;

export function inferredTiming(title: string, timezone: string, interpretation: Interpretation, dates?: { dueOn: string | null; plannedOn: string | null }): TaskTiming | null {
  const text = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const reminderRequested = interpretation.signals.reminderLeadMinutes !== undefined || /\b(?:recuerdame|acuerdate|recordatorio|avisame)\b/.test(text);
  const recurrenceText = interpretation.signals.recurrence ? title.match(/\bcada\b.*|\b(?:todos los|diariamente|semanalmente|mensualmente)\b.*/i)?.[0] : undefined;
  const time = interpretation.signals.time;
  if (!time && !reminderRequested && !recurrenceText && !interpretation.signals.timeAmbiguous) return null;
  const field = dates?.plannedOn && !dates.dueOn ? 'plannedTime' : dates?.dueOn ? 'dueTime'
    : interpretation.date?.field === 'dueOn' || interpretation.signals.timeRelation === 'before' ? 'dueTime' : 'plannedTime';
  return { timezone, reminderRequested, ...(interpretation.signals.reminderLeadMinutes !== undefined ? { reminderLeadMinutes: interpretation.signals.reminderLeadMinutes } : {}), ...(interpretation.signals.timeSuggested ? { timeSuggested: true } : {}), ...(interpretation.signals.timeAmbiguous ? { timeNeedsClarification: true } : {}), ...(time ? { [field]: time, ...(interpretation.signals.timeApproximate ? { [`${field}Approximate`]: true } : {}) } : {}), ...(field === 'dueTime' && interpretation.signals.timeRelation === 'before' ? { dueRelation: 'BEFORE' as const } : {}), ...(recurrenceText ? { recurrenceText } : {}) };
}

export function formatTaskTime(timing: TaskTiming | null | undefined, field: 'dueTime' | 'plannedTime'): string {
  const time = timing?.[field];
  return time ? `${time}${timing?.[`${field}Approximate`] ? ' aprox.' : ''}${timing?.timeSuggested ? ' · hora sugerida' : ''}` : '';
}

// A contract, not a scheduler: no notification is promised or marked as delivered.
export function reminderIntent(task: { status?: string; dueOn: string | null; plannedOn: string | null; timing?: TaskTiming | null }) {
  if (task.status === 'DONE' || !task.timing?.reminderRequested) return null;
  const { timing } = task;
  const day = timing.dueTime ? task.dueOn : task.plannedOn;
  const time = timing.dueTime ?? timing.plannedTime;
  return { state: 'UNSCHEDULED' as const, day, time: time ?? null, timezone: timing.timezone, needsTime: !day || !time, approximate: Boolean(timing.dueTime ? timing.dueTimeApproximate : timing.plannedTimeApproximate), conditional: Boolean(timing.condition), recurring: Boolean(timing.recurrenceText) };
}
