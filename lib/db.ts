import { PrismaClient } from "@prisma/client";
const cache = globalThis as typeof globalThis & { db?: PrismaClient };
export const db = (cache.db ??= new PrismaClient());
export function home(ownerId: string) {
  return db.workspace.upsert({
    where: { ownerId },
    update: {},
    create: {
      ownerId,
      members: { create: { userId: ownerId, role: "owner" } },
    },
  });
}
export function scope(userId: string) {
  return {
    deleted: false,
    workspace: {
      ownerId: userId,
      members: { some: { userId, role: "owner" } },
    },
  };
}
