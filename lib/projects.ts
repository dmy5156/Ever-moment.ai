import { allowed } from "./access";
import { db, scope, home } from "./db";
import { design, Design, guestView } from "@/packages/domain/design";
const facts = (d: Design) =>
  d.events.map(({ slug, title, venue, start, zone }) => ({
    slug,
    title,
    venue,
    start,
    zone,
  }));
export async function create(user: string, input: unknown) {
  const document = design.parse(input);
  if (document.events.some((e) => e.page.photo)) throw new InvalidAsset();
  return db.project.create({
    data: {
      workspaceId: (await home(user)).id,
      events: { create: facts(document) },
      versions: { create: { revision: 1, document } },
    },
  });
}
export async function read(userId: string, id: string) {
  const p = await db.project.findFirst({
    where: { id, ...scope(userId) },
    include: { versions: { orderBy: { revision: "desc" }, take: 1 } },
  });
  if (p)
    return {
      id,
      restricted: p.restricted,
      slug: p.slug,
      live: p.live,
      revision: p.revision,
      document: design.parse(p.versions[0].document),
    };
}
export async function published(slug: string, token?: string) {
  return db.$transaction(
    async (tx) => {
      const p = await tx.project.findFirst({
        where: { slug, deleted: false, live: { not: null } },
        select: { id: true, live: true, restricted: true },
      });
      if (!p?.live || !(await allowed(p, token, tx))) return;
      const version = await tx.version.findUniqueOrThrow({
        where: { projectId_revision: { projectId: p.id, revision: p.live } },
      });
      return guestView(version.document);
    },
    { isolationLevel: "RepeatableRead" },
  );
}
export function change(
  userId: string,
  id: string,
  revision: number,
  action: "save" | "publish" | "remove" | "unpublish",
  input?: unknown,
  target = revision,
) {
  return db.$transaction(async (tx) => {
    const where = { id, revision, ...scope(userId) };
    const document = action === "save" ? design.parse(input) : null;
    const data = document
      ? { revision: { increment: 1 } }
      : action === "remove"
        ? { deleted: true, live: null }
        : { live: action === "publish" ? target : null };
    if (!(await tx.project.updateMany({ where, data })).count) return false;
    if (document) {
      const ids = [
        ...new Set(
          document.events.flatMap((e) => (e.page.photo ? [e.page.photo] : [])),
        ),
      ];
      if (
        ids.length !==
        (await tx.asset.count({ where: { projectId: id, id: { in: ids } } }))
      )
        throw new InvalidAsset();
      await tx.event.deleteMany({ where: { projectId: id } });
      await tx.event.createMany({
        data: facts(document).map((e) => ({ ...e, projectId: id })),
      });
      await tx.version.create({
        data: { projectId: id, revision: revision + 1, document },
      });
    }
    if (action !== "save")
      await tx.grant.updateMany({
        where: { projectId: id, revoked: false },
        data: { revoked: true },
      });
    if (action === "publish") {
      const snapshot = await tx.version.findUniqueOrThrow({
        where: { projectId_revision: { projectId: id, revision: target } },
      });
      design.parse(snapshot.document);
    }
    return true;
  });
}

export class InvalidAsset extends Error {}
