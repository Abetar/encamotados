import 'server-only';
import { db } from './db';
import { getSession } from './auth';
export async function authorizeMutation(request: Request) {
  const origin = request.headers.get('origin');
  const expected = process.env.NEXTAUTH_URL ? new URL(process.env.NEXTAUTH_URL).origin : new URL(request.url).origin;
  if (origin !== expected) return { error: Response.json({ error: 'Origen no permitido' }, { status: 403 }) };
  const session = await getSession();
  if (!session?.user.id) return { error: Response.json({ error: 'Inicia sesión' }, { status: 401 }) };
  // A database upsert makes the quota atomic across serverless instances.
  const minute = Math.floor(Date.now() / 60_000);
  const key = `write:${session.user.id}`;
  const windowStart = new Date(minute * 60_000);
  const result = await db.$queryRaw<Array<{ hits: number }>>`
    INSERT INTO "RateLimit" ("key", "windowStart", "hits") VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key") DO UPDATE SET
    "hits" = CASE WHEN "RateLimit"."windowStart" = ${windowStart} THEN "RateLimit"."hits" + 1 ELSE 1 END,
    "windowStart" = ${windowStart} RETURNING "hits"`;
  if (result[0].hits > 60) return { error: Response.json({ error: 'Espera un momento e inténtalo de nuevo' }, { status: 429, headers: { 'Retry-After': '60' } }) };
  return { userId: session.user.id };
}
export async function readBody(request: Request) {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new Error('INVALID_BODY');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('INVALID_BODY');
  let length = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 20_000) { await reader.cancel(); throw new Error('INVALID_BODY'); }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}
