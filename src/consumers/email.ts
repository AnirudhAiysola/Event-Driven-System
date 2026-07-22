import { Kafka } from "kafkajs";
import { prisma } from "../db.js";

const kafka = new Kafka({
  clientId: "email-consumer",
  brokers: ["localhost:19092"],
});

const CONSUMER_NAME = "email";

function isUniqueViolation(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e as any).code === "P2002"
  );
}

async function main() {
  const consumer = kafka.consumer({ groupId: "email-group" });
  await consumer.connect();
  await consumer.subscribe({ topic: "order.created", fromBeginning: true });
  console.log("email consumer listening…");

  await consumer.run({
    eachMessage: async ({ message }) => {
      const payload = JSON.parse(message.value!.toString());
      const eventId = payload.orderId; // using orderId as the dedup key for now

      // dedup: try to claim the event. unique constraint rejects the duplicate.
      try {
        await prisma.processedEvent.create({
          data: { consumer: CONSUMER_NAME, eventId },
        });
      } catch (e) {
        if (isUniqueViolation(e)) {
          console.log(`⏭️  already processed ${eventId}, skipping`);
          return;
        }
        throw e;
      }

      // we won the claim → do the work
      console.log(`📧 sending confirmation email for order ${payload.orderId}`);
    },
  });
}

main().catch(console.error);
