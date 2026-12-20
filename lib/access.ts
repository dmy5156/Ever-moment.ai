import { createHash, randomBytes } from "node:crypto";
import { db, scope } from "./db";
import type { Prisma } from "@prisma/client";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function allowed(
  p: { id: string; restricted: boolean; live: number | null },
  token = "",
  tx: Prisma.TransactionClient = db,
) {
  if (!p.live) return false;
  if (!p.restricted) return true;
  return (
    !!token &&
    !!(await tx.grant.findFirst({
      where: {
        projectId: p.id,
        revision: p.live,
        digest: digest(token),
        revoked: false,
        expiresAt: { gt: new Date() },
      },
    }))
  );
}
export function access(
  userId: string,
  id: string,
  action: "private" | "unlisted" | "revoke" | "issue",
) {
  return db.$transaction(async (tx) => {
    if (
      !(
        await tx.project.updateMany({
          where: { id, ...scope(userId) },
          data: { updatedAt: new Date() },
        })
      ).count
    )
      return null;
    const p = await tx.project.findUniqueOrThrow({ where: { id } });
    if (action === "issue") {
      if (!p.restricted || !p.live) return null;
      const token = randomBytes(32).toString("base64url");
      await tx.grant.create({
        data: {
          projectId: id,
          digest: digest(token),
          revision: p.live,
          expiresAt: new Date(Date.now() + 7 * 86400000),
        },
      });
      return { token };
    }
    await tx.grant.updateMany({
      where: { projectId: id, revoked: false },
      data: { revoked: true },
    });
    if (action !== "revoke")
      await tx.project.update({
        where: { id },
        data: { restricted: action === "private", slug: crypto.randomUUID() },
      });
    return { ok: true };
  });
}
