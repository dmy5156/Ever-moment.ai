import { auth } from "@/lib/auth";
import { db, scope } from "@/lib/db";
import { enqueue, renderInput } from "@/lib/exports";
export async function POST(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  if (!s || r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(null, { status: 403 });
  const input = renderInput.safeParse(await r.json().catch(() => null));
  if (!input.success) return Response.json(null, { status: 400 });
  const job = await enqueue(s.user.id, input.data);
  return Response.json(job ?? null, { status: job ? 202 : 409 });
}
export async function GET(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  const id = new URL(r.url).searchParams.get("id") || "";
  const job = s && (await db.renderJob.findUnique({ where: { id } }));
  if (
    !s ||
    !job ||
    !(await db.project.findFirst({
      where: { id: job.projectId, ...scope(s.user.id) },
    }))
  )
    return Response.json(null, { status: 404 });
  if (!job.output)
    return Response.json(job.status, {
      status: job.status === "failed" ? 422 : 202,
    });
  return new Response(new Uint8Array(job.output), {
    headers: {
      "Content-Type": job.format === "pdf" ? "application/pdf" : "image/png",
      "Content-Disposition":
        'attachment; filename="invitation.' + job.format + '"',
      "Cache-Control": "private,no-store",
    },
  });
}
