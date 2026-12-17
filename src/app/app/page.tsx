import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { Dashboard } from '@/components/dashboard';
import { todayIn } from '@/lib/tasks';
import { taskTimingSchema } from '@/lib/timing';
import { preferencesOf, repeatSchema } from '@/lib/automation';
import { pushConfiguration } from '@/lib/push-server';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mis pendientes', robots: { index: false, follow: false } };
export default async function AppPage() {
  const session = await getSession();
  if (!session?.user.id) redirect('/acceso');
  const [tasks, user] = await Promise.all([
    db.task.findMany({ where: { ownerId: session.user.id }, orderBy: { createdAt: 'desc' }, include: { reminders: { select: { kind: true, state: true, dueAt: true, reason: true } }, recurrence: { select: { rule: true, active: true } } } }),
    db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { timezone: true, reminderPreferences: true } }),
  ]);
  const preferences = preferencesOf(user.reminderPreferences);
  return <Dashboard tasks={tasks.map(({ id, createdAt, title, description, status, priority, category, dueOn, plannedOn, estimateMinutes, timing, followUpOn, reminderMode, manualReminderAt, reminders, recurrence }) => ({ id, createdAt: createdAt.toISOString(), title, description, status, priority, category, dueOn, plannedOn, estimateMinutes, followUpOn, reminderMode, manualReminderAt: manualReminderAt?.toISOString() ?? null, reminders: reminders.map(row => ({ ...row, dueAt: row.dueAt?.toISOString() ?? null })), repeat: recurrence?.active ? repeatSchema.safeParse(recurrence.rule).data ?? null : null, timing: taskTimingSchema.safeParse(timing).data ?? null }))} name={session.user.name?.split(' ')[0] ?? 'por aquí'} today={todayIn(user.timezone)} timezone={user.timezone} automaticReminders={preferences.automatic} recurringLeadMinutes={preferences.recurringLeadEnabled ? preferences.leadMinutes : 0} workSchedule={preferences} deliveryReady={Boolean(pushConfiguration()) && process.env.REMINDER_RUNNER_ENABLED === 'true'}/>;
}
