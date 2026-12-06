import type { ReminderPreferences } from './automation';
import { taskTimingSchema } from './timing';
import { localInstant, outsideQuiet } from './schedule-time';
import { detectTime } from './interpretation/times';

export type Schedulable = { title?: string; status: string; dueOn: string | null; plannedOn: string | null; followUpOn: string | null; timing: unknown; reminderMode: string; manualReminderAt: Date | null };
export function reminderPlan(task: Schedulable, prefs: ReminderPreferences, zone: string, kind: string, now = new Date(), allowDue = false): { at: Date | null; reason: string | null } {
  if (task.status !== 'OPEN') return { at: null, reason: 'COMPLETED' };
  const timing = taskTimingSchema.safeParse(task.timing).data;
  let at: Date | null;
  if (kind === 'FOLLOW_UP') {
    if (!task.followUpOn) return { at: null, reason: 'DISABLED' };
    at = localInstant(task.followUpOn, prefs.defaultTime, zone);
  } else {
    if (task.reminderMode === 'OFF') return { at: null, reason: 'DISABLED' };
    if (task.reminderMode === 'MANUAL') at = task.manualReminderAt;
    else {
      if (!prefs.automatic && !timing?.reminderRequested) return { at: null, reason: 'DISABLED' };
      if (timing?.condition) return { at: null, reason: 'CONDITION_REQUIRES_REVIEW' };
      const due = Boolean(task.dueOn);
      const day = due ? task.dueOn : task.plannedOn;
      const time = due ? timing?.dueTime : timing?.plannedTime;
      if (!day) return { at: null, reason: 'NEEDS_DAY' };
      if (!time && (timing?.timeNeedsClarification || detectTime(task.title ?? '').ambiguous)) return { at: null, reason: 'NEEDS_TIME' };
      if (due ? timing?.dueTimeApproximate : timing?.plannedTimeApproximate) return { at: null, reason: 'APPROXIMATE_TIME' };
      // An unresolved clock preserved in a title never supplies an invented AM/PM.
      at = localInstant(day, time ?? prefs.defaultTime, zone);
      if (at && time) at = new Date(at.getTime() - prefs.leadMinutes * 60_000);
    }
  }
  if (!at) return { at: null, reason: 'INVALID_OR_AMBIGUOUS_TIME' };
  at = outsideQuiet(at, zone, prefs);
  if (!at) return { at: null, reason: 'INVALID_OR_AMBIGUOUS_TIME' };
  if (at.getTime() <= now.getTime() - (allowDue ? 60 * 60_000 : 0)) return { at: null, reason: 'PASSED' };
  return { at, reason: null };
}
