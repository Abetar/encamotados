import { scheduleAfterMutation } from '@/lib/scheduler-after';
import { authorizeMutation, readBody } from '@/lib/http';
import { captureBatchInput, saveCaptureBatch, CaptureConflict } from '@/lib/batch';
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const input = captureBatchInput.safeParse(await readBody(request));
    if (!input.success) return Response.json({ error: 'Revisa los pendientes antes de guardar (máximo 20 por captura).' }, { status: 400 });
    const saved = await saveCaptureBatch(auth.userId!, input.data);
    scheduleAfterMutation(auth.userId!); return Response.json(saved, { status: saved.replayed ? 200 : 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof CaptureConflict) return Response.json({ error: error.message }, { status: 409 });
    const invalid = error instanceof SyntaxError || (error instanceof Error && error.message === 'INVALID_BODY');
    return Response.json({ error: invalid ? 'Solicitud inválida' : 'No pudimos confirmar el guardado. Conservamos la captura: puedes reintentar sin duplicarla.' }, { status: invalid ? 400 : 503 });
  }
}
