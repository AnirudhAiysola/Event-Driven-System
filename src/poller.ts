import { Kafka } from "kafkajs";
import { prisma } from "./db.js";

const kafka = new Kafka({
  clientId: "outbox-poller",
  brokers: ["localhost:19092"],
});
const producer = kafka.producer();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function tick() {
  // 1. grab a batch of unpublished rows, oldest first
  const events = await prisma.outboxEvent.findMany({
    where: { publishedAt: null },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  if (events.length === 0) return;

  // 2. publish each to its topic
  for (const event of events) {
    const payload = event.payload as { orderId: string };

    await producer.send({
      topic: event.topic,
      messages: [
        {
          key: payload.orderId, // ← partition key
          value: JSON.stringify(event.payload),
        },
      ],
    });

    // 3. mark published
    await prisma.outboxEvent.update({
      where: { id: event.id },
      data: { publishedAt: new Date() },
    });
  }

  console.log(`published ${events.length} event(s)`);
}

async function main() {
  await producer.connect();
  console.log("poller started, watching outbox…");

  while (true) {
    try {
      await tick();
    } catch (err) {
      console.error("tick failed:", err);
      // don't crash the loop — just log and retry next tick
    }
    await sleep(500);
  }
}

main().catch(console.error);
