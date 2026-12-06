import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { authorizeMutation, readBody } from "@/lib/http";
import { preferencesOf } from "@/lib/automation";
import { reminderDeliveryStatus } from "@/lib/reminder-plan";
export async function GET(request: Request) {
  const session = await getSession();
  const token = new URL(request.url).searchParams.get("token");
  if (!session?.user.id || !token || token.length > 100)
    return new Response(null, { status: 404 });
  const delivery = await db.pushDelivery.findFirst({
    where: { token, ownerId: session.user.id },
    include: {
      reminder: {
        include: {
          task: true,
          owner: { select: { reminderPreferences: true } },
        },
      },
    },
  });
  const row = delivery?.reminder;
  const now = new Date();
  if (
    !row ||
    delivery!.version !== row.version ||
    row.task.status !== "OPEN" ||
    !["PENDING", "PROCESSING", "SENT"].includes(row.state) ||
    !row.dueAt ||
    row.dueAt.getTime() > now.getTime() + 1000 ||
    reminderDeliveryStatus(row.dueAt, row.kind, now) === "EXPIRED"
  )
    return new Response(null, { status: 404 });
  const late = reminderDeliveryStatus(row.dueAt, row.kind, now) === "LATE";
  const show = preferencesOf(row.owner.reminderPreferences).showContent;
  return Response.json(
    {
      title: show ? row.task.title : "Encamotados",
      body:
        row.kind === "FOLLOW_UP"
          ? late
            ? "Tienes un seguimiento atrasado por revisar."
            : "¿Ya se resolvió? Toca para revisar tu seguimiento."
          : late
            ? "Tienes un recordatorio atrasado por revisar."
            : "Tienes un pendiente por revisar.",
      tag: `reminder:${row.id}:${row.version}`,
      url: `/app?task=${encodeURIComponent(row.taskId)}${row.kind === "FOLLOW_UP" ? "&followup=1" : ""}`,
      token,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(request: Request) {
  try {
    const auth = await authorizeMutation(request);
    if (auth.error) return auth.error;
    const body = z
      .object({ token: z.string().uuid() })
      .strict()
      .safeParse(await readBody(request));
    if (!body.success) return new Response(null, { status: 400 });
    await db.pushDelivery.updateMany({
      where: { token: body.data.token, ownerId: auth.userId },
      data: { shownAt: new Date() },
    });
    return Response.json({ ok: true });
  } catch {
    return new Response(null, { status: 503 });
  }
}
