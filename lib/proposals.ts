import { db, scope } from "./db";
import { mock, patch, request, tone } from "@/packages/domain/plan";
import { design } from "@/packages/domain/design";
export async function reserve(userId: string, data: unknown) {
  const input = request.parse(data);
  return db.$transaction(async (tx) => {
    const p = await tx.project.findFirst({
      where: { id: input.projectId, revision: input.base, ...scope(userId) },
    });
    if (!p) return false;
    const workspaceId = p.workspaceId;
    const exists = await tx.proposal.findUnique({ where: { id: input.id } });
    if (exists) return exists.projectId === p.id;
    if (
      !(await tx.event.findFirst({
        where: { projectId: p.id, slug: input.ceremony },
      }))
    )
      return false;
    if (
      (
        await tx.wallet.createMany({
          data: [{ workspaceId, available: 10 }],
          skipDuplicates: true,
        })
      ).count
    )
      await tx.credit.create({
        data: { id: "grant-" + workspaceId, workspaceId, amount: 10 },
      });
    if (
      !(
        await tx.wallet.updateMany({
          where: { workspaceId, available: { gt: 0 } },
          data: { available: { decrement: 1 } },
        })
      ).count
    )
      return false;
    await tx.credit.create({
      data: { id: "reserve-" + input.id, workspaceId, amount: -1 },
    });
    await tx.proposal.create({ data: { ...input, workspaceId } });
    return true;
  });
}
export async function settle(id: string, failed = false) {
  return db.$transaction(async (tx) => {
    const job = await tx.proposal.findFirst({
      where: { id, status: "queued" },
    });
    if (!job) return;
    const { workspaceId } = job;
    const result = failed
      ? undefined
      : patch.parse(await mock.plan(tone.parse(job.tone)));
    if (
      !(
        await tx.proposal.updateMany({
          where: { id, status: "queued" },
          data: { status: failed ? "failed" : "ready", result },
        })
      ).count
    )
      return;
    await tx.credit.create({
      data: {
        id: (failed ? "refund-" : "settle-") + id,
        workspaceId,
        amount: failed ? 1 : 0,
      },
    });
    if (failed)
      await tx.wallet.update({
        where: { workspaceId },
        data: { available: { increment: 1 } },
      });
  });
}
export async function proposal(userId: string, id: string) {
  const job = await db.proposal.findUnique({ where: { id } });
  if (
    !job ||
    !(await db.project.findFirst({
      where: { id: job.projectId, ...scope(userId) },
    }))
  )
    return null;
  return {
    status: job.status,
    base: job.base,
    ceremony: job.ceremony,
    result: job.result ? patch.parse(job.result) : null,
  };
}
