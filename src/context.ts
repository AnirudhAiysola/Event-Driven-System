import { prisma } from "./db.js";
import { createLoaders } from "./loaders.js";

export interface Context {
  prisma: typeof prisma;
  userId: string | null;
  loaders: ReturnType<typeof createLoaders>;
}

export async function createContext({ req }: any): Promise<Context> {
  return {
    prisma,
    userId: (req.headers["x-user-id"] as string) ?? null,
    loaders: createLoaders(prisma),
  };
}
