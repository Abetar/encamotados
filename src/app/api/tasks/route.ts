import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { db } from '@/lib/db';
import { taskInput } from '@/lib/tasks';
import { resolveTaskCreation } from '@/lib/task-creation';
import { accountForSchedule, createManagedTask, ScheduleError } from '@/lib/task-service';
import { authorizeMutation, readBody } from '@/lib/http';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const raw = await readBody(request);
    const parsed = taskInput.safeParse(raw);
    if (!parsed.success) return Response.json({ error: 'Revisa los campos del pendiente' }, { status: 400 });
    const task = await db.$transaction(async tx => { const user = await accountForSchedule(tx, auth.userId!); return createManagedTask(tx, auth.userId!, resolveTaskCreation(raw, user.timezone), user); }, { timeout: 20_000 });
    scheduleAfterMutation(auth.userId!); return Response.json(task, { status: 201 });
  } catch (error) {
    const invalid = error instanceof ScheduleError || error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: error instanceof ScheduleError ? error.message : invalid ? 'Solicitud inválida' : 'No pudimos guardar el pendiente' }, { status: invalid ? 400 : 503 });
  }
}
