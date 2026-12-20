import { z } from "zod";
import { auth } from "@/lib/auth";
import { access } from "@/lib/access";
export async function POST(r: Request) {
  const s = await auth.api.getSession({ headers: r.headers });
  if (!s || r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(null, { status: 403 });
  const data = z
    .strictObject({
      id: z.uuid(),
      action: z.enum(["private", "unlisted", "revoke", "issue"]),
    })
    .safeParse(await r.json().catch(() => null));
  if (!data.success) return Response.json(null, { status: 400 });
  const result = await access(s.user.id, data.data.id, data.data.action);
  return Response.json(result, {
    status: result ? 200 : 409,
    headers: { "Cache-Control": "no-store" },
  });
}
