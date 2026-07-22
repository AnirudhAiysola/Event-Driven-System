import DataLoader from "dataloader";
import type { prisma as PrismaType } from "./db.js";

export function createLoaders(prisma: typeof PrismaType) {
  return {
    userById: new DataLoader<string, any>(async (ids) => {
      const users = await prisma.user.findMany({
        where: { id: { in: [...ids] } },
      });
      const byId = new Map(users.map((u) => [u.id, u]));
      return ids.map((id) => byId.get(id) ?? null);
    }),
  };
}
