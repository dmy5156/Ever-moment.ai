import { db, scope } from "@/lib/db";
import { auth } from "@/lib/auth";
export async function GET(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  const id = new URL(r.url).searchParams.get("id") || "";
  if (
    !s ||
    !(await db.project.findFirst({ where: { id, ...scope(s.user.id) } }))
  )
    return Response.json(null, { status: 404 });
  const rows = await db.response.findMany({
    where: { projectId: id },
    select: { name: true, count: true, ceremony: true },
  });
  const headers = { "Cache-Control": "private,no-store" };
  if (new URL(r.url).searchParams.has("csv")) {
    if (
      !(await db.purchase.findFirst({
        where: { projectId: id, state: "paid" },
      }))
    )
      return Response.json(null, { status: 403 });
    return new Response(
      [
        "Name,Event,Guests",
        ...rows.map((a) => "\"'" + a.name + '",' + a.ceremony + "," + a.count),
      ].join("\r\n"),
      {
        headers: {
          ...headers,
          "Content-Type": "text/csv",
          "Content-Disposition": 'attachment; filename="guests.csv"',
        },
      },
    );
  }
  return Response.json(rows, { headers });
}
