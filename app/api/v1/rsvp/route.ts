import { allowed } from "@/lib/access";

import { db } from "@/lib/db";
import { guestView } from "@/packages/domain/design";
import { z } from "zod";
export async function POST(req: Request) {
  if (req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(false, { status: 403 });
  const data = z
    .strictObject({
      slug: z.uuid(),
      ceremony: z.string().max(30),
      name: z
        .string()
        .trim()
        .min(1)
        .max(80)
        .regex(/^[\p{L}\p{M} .'-]+$/u),
      count: z.number().int().min(0).max(10),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return Response.json(false, { status: 400 });
  const { slug, ...response } = data.data;
  const ok = await db.$transaction(
    async (tx) => {
      const p = await tx.project.findFirst({ where: { slug, deleted: false } });
      if (
        !p?.live ||
        !(await allowed(
          p,
          req.headers
            .get("cookie")
            ?.split("; ")
            .find((k) => k.startsWith("invite-" + slug + "="))
            ?.split("=")[1],
          tx,
        ))
      )
        return false;
      const v = await tx.version.findUniqueOrThrow({
        where: { projectId_revision: { projectId: p.id, revision: p.live } },
      });
      if (
        !guestView(v.document)?.events.some(
          (e) =>
            e.slug === response.ceremony && e.page.sections.includes("RSVP"),
        )
      )
        return false;
      if (
        (await tx.response.count({
          where: {
            projectId: p.id,
            createdAt: { gt: new Date(Date.now() - 60000) },
          },
        })) >= 30
      )
        return false;
      await tx.response.create({ data: { projectId: p.id, ...response } });
      return true;
    },
    { isolationLevel: "Serializable" },
  );
  return Response.json(ok, { status: ok ? 201 : 409 });
}
