import { db } from '@/lib/db';
import { taskInput } from '@/lib/tasks';
import { resolveTaskCreation } from '@/lib/task-creation';
import { timingForDatabase } from '@/lib/task-data';
import { authorizeMutation, readBody } from '@/lib/http';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const raw = await readBody(request);
    const parsed = taskInput.safeParse(raw);
    if (!parsed.success) return Response.json({ error: 'Revisa los campos del pendiente' }, { status: 400 });
    const user = await db.user.findUniqueOrThrow({ where: { id: auth.userId }, select: { timezone: true } });
    const data = resolveTaskCreation(raw, user.timezone);
    const task = await db.task.create({ data: { ...data, ownerId: auth.userId!, timing: timingForDatabase(data.timing) } });
    return Response.json(task, { status: 201 });
  } catch (error) {
    const invalid = error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: invalid ? 'Solicitud inválida' : 'No pudimos guardar el pendiente' }, { status: invalid ? 400 : 503 });
  }
}
