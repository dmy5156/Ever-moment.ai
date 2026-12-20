import { db, scope } from "./db";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
export function ticket(id: string) {
  const secret = process.env.RENDER_SECRET;
  if (!secret || secret.length < 32) throw Error("Render key required");
  return createHmac("sha256", secret).update(id).digest("hex");
}
export function authorized(id: string, signature: string) {
  return (
    /^[0-9a-f]{64}$/.test(signature) &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(ticket(id)))
  );
}
export const renderInput = z.strictObject({
  projectId: z.uuid(),
  revision: z.number().int().positive(),
  ceremony: z.string().max(30),
  format: z.enum(["png", "pdf"]),
});
export async function enqueue(userId: string, input: unknown) {
  const data = renderInput.parse(input);
  const { projectId: id, ceremony, revision } = data;
  if (
    !(await db.project.findFirst({
      where: {
        ...scope(userId),
        id,
        revision,
        events: { some: { slug: ceremony } },
      },
    }))
  )
    return;
  if (
    (await db.renderJob.count({
      where: {
        projectId: id,
        createdAt: { gt: new Date(Date.now() - 3600000) },
      },
    })) >= 20
  )
    return;
  return db.renderJob.upsert({
    where: { projectId_revision_ceremony_format: data },
    create: data,
    update: {},
    select: { id: true, status: true },
  });
}
