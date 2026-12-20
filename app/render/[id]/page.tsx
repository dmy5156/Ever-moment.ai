import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { authorized } from "@/lib/exports";
import { db } from "@/lib/db";
import { design } from "@/packages/domain/design";
import { media } from "@/lib/media";
import Render from "./render";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!authorized(id, (await headers()).get("x-render-ticket") || ""))
    notFound();
  const job = await db.renderJob.findFirst({ where: { id, status: "queued" } });
  if (!job) notFound();
  const { projectId, revision, ceremony } = job;
  const v = await db.version.findUniqueOrThrow({
    where: { projectId_revision: { projectId, revision } },
    include: { project: { include: { workspace: true } } },
  });
  if (v.project.deleted) notFound();
  const d = design.parse(v.document),
    e = d.events.find((a) => a.slug === ceremony)!;
  const bytes = e.page.photo
    ? await media(e.page.photo, v.project.workspace.ownerId)
    : undefined;
  if (e.page.photo && !bytes) notFound();
  return (
    <Render
      names={d.names}
      locale={d.locale}
      e={e}
      photo={
        bytes
          ? "data:image/webp;base64," + Buffer.from(bytes).toString("base64")
          : undefined
      }
    />
  );
}
