import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { db } from '@/lib/db';
import { taskPatch } from '@/lib/tasks';
import { authorizeMutation, readBody } from '@/lib/http';
import { lockOwnedTask, updateManagedTask, ScheduleError } from '@/lib/task-service';
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const parsed = taskPatch.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Revisa los campos del pendiente' }, { status: 400 });
    const { id } = await context.params;
    const result = await db.$transaction(tx => updateManagedTask(tx, id, auth.userId!, parsed.data), { timeout: 20_000 });
    if (result) scheduleAfterMutation(auth.userId!); return result ? Response.json({ ok: true }) : Response.json({ error: 'Pendiente no encontrado' }, { status: 404 });
  } catch (error) {
    const invalid = error instanceof ScheduleError || error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: error instanceof ScheduleError ? error.message : invalid ? 'Solicitud inválida' : 'No pudimos actualizar el pendiente' }, { status: invalid ? 400 : 503 });
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const { id } = await context.params;
    const result = await db.$transaction(async tx => { const task = await lockOwnedTask(tx, id, auth.userId!); if (!task) return { count: 0 }; if (task.recurrenceId && task.status === 'OPEN') await tx.recurrence.updateMany({ where: { id: task.recurrenceId, ownerId: auth.userId }, data: { active: false } }); return tx.task.deleteMany({ where: { id, ownerId: auth.userId } }); });
    if (result.count) scheduleAfterMutation(auth.userId!); return result.count ? new Response(null, { status: 204 }) : Response.json({ error: 'Pendiente no encontrado' }, { status: 404 });
  } catch { return Response.json({ error: 'No pudimos eliminar el pendiente' }, { status: 503 }); }
}
