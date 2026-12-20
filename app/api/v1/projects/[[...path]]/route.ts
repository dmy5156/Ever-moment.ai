import { auth } from "@/lib/auth";
import { read, change, create, InvalidAsset } from "@/lib/projects";
import { db, scope } from "@/lib/db";
import { z } from "zod";
import { design } from "@/packages/domain/design";
type Context = { params: Promise<{ path?: string[] }> };
const reply = Response.json.bind(Response);
async function handle(req: Request, ctx: Context) {
  const user = (await auth.api.getSession({ headers: req.headers }))?.user.id;
  if (!user) return reply(null, { status: 401 });
  const { path = [] } = await ctx.params;
  const [id] = path;
  if (path.length > 1 || (id && !z.uuid().safeParse(id).success))
    return reply(null, { status: 404 });
  if (req.method === "GET") {
    const data = id
      ? await read(user, id)
      : await db.project.findMany({
          where: scope(user),
          select: { id: true, revision: true, live: true, slug: true },
        });
    return reply(data ?? null, { status: data ? 200 : 404 });
  }
  if (
    req.headers.get("origin") !== process.env.BETTER_AUTH_URL ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return reply(null, { status: 403 });
  const body = await req.text();
  if (body.length > 250000) return reply(null, { status: 413 });
  try {
    const input = JSON.parse(body);
    if (!id && req.method === "POST")
      return reply(await create(user, input), { status: 201 });
    if (id && req.method === "PATCH") {
      const { revision, action, document, target } = z
        .strictObject({
          revision: z.number().int().positive(),
          action: z.enum(["save", "publish", "unpublish", "remove"]),
          document: design.optional(),
          target: z.number().int().positive().optional(),
        })
        .parse(input);
      if (target && target > revision) return reply(null, { status: 400 });
      const ok = await change(user, id, revision, action, document, target);
      return reply(ok, { status: ok ? 200 : 409 });
    }
  } catch (error) {
    if (!(
      error instanceof InvalidAsset ||
      error instanceof SyntaxError ||
      error instanceof z.ZodError
    ))
      throw error;
  }
  return reply(null, { status: 400 });
}
export { handle as GET, handle as POST, handle as PATCH };
