import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { Dashboard } from '@/components/dashboard';
import { todayIn } from '@/lib/tasks';
import { taskTimingSchema } from '@/lib/timing';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mis pendientes', robots: { index: false, follow: false } };
export default async function AppPage() {
  const session = await getSession();
  if (!session?.user.id) redirect('/acceso');
  const [tasks, user] = await Promise.all([
    db.task.findMany({ where: { ownerId: session.user.id }, orderBy: { createdAt: 'desc' } }),
    db.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { timezone: true } }),
  ]);
  return <Dashboard tasks={tasks.map(({ id, title, description, status, priority, category, dueOn, plannedOn, estimateMinutes, timing }) => ({ id, title, description, status, priority, category, dueOn, plannedOn, estimateMinutes, timing: taskTimingSchema.safeParse(timing).data ?? null }))} name={session.user.name?.split(' ')[0] ?? 'por aquí'} today={todayIn(user.timezone)} timezone={user.timezone}/>;
}
