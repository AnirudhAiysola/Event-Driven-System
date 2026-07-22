import type { Context } from "./context.js";

export const resolvers = {
  Query: {
    events: (_p: unknown, _a: unknown, ctx: Context) =>
      ctx.prisma.event.findMany(),
    event: async (_p: any, _a: any, ctx: Context) => {
      const result = ctx.prisma.event.findUnique({ where: { id: _a.id } });
      return result;
    },
  },
  Event: {
    organizer: (parent: { organizerId: string }, _a: unknown, ctx: Context) => {
      return ctx.loaders.userById.load(parent.organizerId);
    },
  },
  Mutation: {
    createOrder: async (_p: any, args: any, ctx: any) => {
      if (!ctx.userId) throw new Error("Not logged in");

      return ctx.prisma.$transaction(async (tx: any) => {
        const rows = await tx.$queryRaw<{ available: number }[]>`
    SELECT available FROM "Event" WHERE id = ${args.eventId} FOR UPDATE
  `;
        if (rows.length === 0) throw new Error("Event not found");
        if (rows[0].available < args.quantity)
          throw new Error("Not enough tickets");

        await tx.$executeRaw`
    UPDATE "Event" SET available = available - ${args.quantity}
    WHERE id = ${args.eventId}
  `;

        const order = await tx.order.create({
          data: {
            userId: ctx.userId!,
            eventId: args.eventId,
            quantity: args.quantity,
            expiresAt: new Date(Date.now() + 30 * 1000), // 30 sec — TEST ONLY
          },
        });

        await tx.outboxEvent.create({
          data: {
            topic: "order.created",
            payload: {
              orderId: order.id,
              eventId: args.eventId,
              userId: ctx.userId!,
              quantity: args.quantity,
            },
          },
        });

        return order;
      });
    },
  },
};

//docker compose up -d
