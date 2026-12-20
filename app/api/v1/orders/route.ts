import { order } from "@/lib/billing";
import { auth } from "@/lib/auth";
import { z } from "zod";
export async function POST(r: Request) {
  const session = await auth.api.getSession({ headers: r.headers });
  if (!session || r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(null, { status: 403 });
  const data = z
    .strictObject({ projectId: z.uuid() })
    .safeParse(await r.json().catch(() => null));
  if (!data.success) return Response.json(null, { status: 400 });
  const result = await order(session.user.id, data.data.projectId);
  return Response.json(result, { status: result ? 200 : 409 });
}
