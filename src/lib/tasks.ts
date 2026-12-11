import { z } from 'zod';
import { recommendCategory } from './categories';
import { taskTimingSchema, type TaskTiming } from './timing';
import { reminderChoiceSchema, repeatSchema, civilDay, type RepeatSpec } from './automation';
export const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Fecha inválida');
export const taskInput = z.object({
  title: z.string().trim().min(1, 'Escribe un título').max(200),
  description: z.string().trim().max(5000).default(''),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).default('NORMAL'),
  category: z.string().trim().min(1).max(60).optional(),
  dueOn: dateOnly.nullable().default(null),
  plannedOn: dateOnly.nullable().default(null),
  estimateMinutes: z.number().int().min(1).max(1440).nullable().default(null),
  timing: taskTimingSchema.nullable().default(null),
  reminder: reminderChoiceSchema.optional(), repeat: repeatSchema.nullable().optional(), followUpOn: civilDay.nullable().optional(),
}).strict().transform(value => ({ ...value, category: value.category ?? recommendCategory(value.title) }));
export const taskPatch = z.object({
  reminderScope: z.enum(['ONCE', 'SERIES']).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(5000).optional(),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH']).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  dueOn: dateOnly.nullable().optional(),
  plannedOn: dateOnly.nullable().optional(),
  estimateMinutes: z.number().int().min(1).max(1440).nullable().optional(),
  status: z.enum(['OPEN', 'DONE']).optional(),
  timing: taskTimingSchema.nullable().optional(),
  reminder: reminderChoiceSchema.optional(), repeat: repeatSchema.nullable().optional(), followUpOn: civilDay.nullable().optional(),
}).strict().refine(value => Object.keys(value).length > 0);
export type TaskDTO = {
  id: string; title: string; description: string; status: 'OPEN' | 'DONE'; priority: 'LOW' | 'NORMAL' | 'HIGH';
  category: string; dueOn: string | null; plannedOn: string | null; estimateMinutes: number | null;
  timing?: TaskTiming | null;
  followUpOn?: string | null;
  repeat?: RepeatSpec | null;
  reminderMode?: string;
  manualReminderAt?: string | null;
  reminders?: Array<{ kind: string; state: string; dueAt: string | null; reason: string | null }>;
};
export function todayIn(timezone: string, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function selectTasks(tasks: TaskDTO[], view: string, today: string, query = '') {
  return tasks.filter(task => {
    if (view === 'resolved') return task.status === 'DONE' && task.title.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es'));
    if (task.status !== 'OPEN') return false;
    if (view === 'today' && task.dueOn !== today && task.plannedOn !== today) return false;
    if (view === 'overdue' && (!task.dueOn || task.dueOn >= today)) return false;
    if (view === 'inbox' && (task.dueOn || task.plannedOn)) return false;
    return `${task.title} ${task.description} ${task.category}`.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es'));
  }).sort((a,b) => ({ HIGH: 0, NORMAL: 1, LOW: 2 }[a.priority] - { HIGH: 0, NORMAL: 1, LOW: 2 }[b.priority]) || (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999'));
}
