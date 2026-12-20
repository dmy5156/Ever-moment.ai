import { auth } from "@/lib/auth";
import { proposal, reserve } from "@/lib/proposals";
import { request } from "@/packages/domain/plan";
export async function POST(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  if (!s || r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(false, { status: 403 });
  const input = request.safeParse(await r.json().catch(() => null));
  if (!input.success) return Response.json(false, { status: 400 });
  const ok = await reserve(s.user.id, input.data);
  return Response.json(ok, { status: ok ? 202 : 409 });
}
export async function GET(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  const job =
    s &&
    (await proposal(s.user.id, new URL(r.url).searchParams.get("id") || ""));
  return Response.json(job, {
    status: job ? 200 : 404,
    headers: { "Cache-Control": "private,no-store" },
  });
}
