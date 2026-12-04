import { db } from '@/lib/db';
import { taskPatch } from '@/lib/tasks';
import { authorizeMutation, readBody } from '@/lib/http';
import { timingForDatabase } from '@/lib/task-data';
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const parsed = taskPatch.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Revisa los campos del pendiente' }, { status: 400 });
    const { id } = await context.params;
    const { timing, ...fields } = parsed.data;
    const result = await db.task.updateMany({ where: { id, ownerId: auth.userId }, data: {
      ...fields, ...(timing !== undefined ? { timing: timingForDatabase(timing) } : {}), ...(parsed.data.status ? { completedAt: parsed.data.status === 'DONE' ? new Date() : null } : {}),
    } });
    return result.count ? Response.json({ ok: true }) : Response.json({ error: 'Pendiente no encontrado' }, { status: 404 });
  } catch (error) {
    const invalid = error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: invalid ? 'Solicitud inválida' : 'No pudimos actualizar el pendiente' }, { status: invalid ? 400 : 503 });
  }
}
export async function DELETE(request: Request, context: Context) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const { id } = await context.params;
    const result = await db.task.deleteMany({ where: { id, ownerId: auth.userId } });
    return result.count ? new Response(null, { status: 204 }) : Response.json({ error: 'Pendiente no encontrado' }, { status: 404 });
  } catch { return Response.json({ error: 'No pudimos eliminar el pendiente' }, { status: 503 }); }
}
