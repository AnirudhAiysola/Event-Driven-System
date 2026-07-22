import { prisma } from "./db.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sweep() {
  const result = await prisma.$transaction(async (tx) => {
    // 1. find expired pending orders, lock them so the sweep doesn't
    //    race with a confirmation happening at the same instant
    const expired = await tx.$queryRaw<
      { id: string; eventId: string; quantity: number }[]
    >`
      SELECT id, "eventId", quantity FROM "Order"
      WHERE status = 'PENDING' AND "expiresAt" < now()
      FOR UPDATE SKIP LOCKED
    `;

    if (expired.length === 0) return 0;

    // 2. give tickets back, per event
    for (const order of expired) {
      await tx.$executeRaw`
        UPDATE "Event" SET available = available + ${order.quantity}
        WHERE id = ${order.eventId}
      `;
    }

    // 3. mark them expired — use Prisma's builder, it handles the IN list
    await tx.order.updateMany({
      where: { id: { in: expired.map((o) => o.id) } },
      data: { status: "EXPIRED", expiresAt: null },
    });
    return expired.length;
  });

  if (result > 0)
    console.log(`⏰ expired ${result} order(s), tickets returned`);
}

async function main() {
  console.log("sweeper started, checking every 15s…");
  while (true) {
    try {
      await sweep();
    } catch (err) {
      console.error("sweep failed:", err);
    }
    await sleep(15_000);
  }
}

main().catch(console.error);
