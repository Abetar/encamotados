import { db } from '@/lib/db';
import { taskInput } from '@/lib/tasks';
import { authorizeMutation, readBody } from '@/lib/http';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const parsed = taskInput.safeParse(await readBody(request));
    if (!parsed.success) return Response.json({ error: 'Revisa los campos del pendiente' }, { status: 400 });
    const task = await db.task.create({ data: { ...parsed.data, ownerId: auth.userId! } });
    return Response.json(task, { status: 201 });
  } catch (error) {
    const invalid = error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: invalid ? 'Solicitud inválida' : 'No pudimos guardar el pendiente' }, { status: invalid ? 400 : 503 });
  }
}
