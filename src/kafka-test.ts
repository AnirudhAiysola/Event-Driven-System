import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "ticketing",
  brokers: ["localhost:19092"], // ← the EXTERNAL port
});

async function main() {
  const admin = kafka.admin();
  await admin.connect();
  await admin.createTopics({
    topics: [{ topic: "order.created", numPartitions: 1 }],
  });
  await admin.disconnect();
  console.log("topic created ✅");

  const producer = kafka.producer();
  await producer.connect();
  await producer.send({
    topic: "order.created",
    messages: [
      {
        key: "order-1",
        value: JSON.stringify({ orderId: "order-1", hello: "world" }),
      },
    ],
  });
  console.log("message sent ✅");
  await producer.disconnect();

  const consumer = kafka.consumer({ groupId: "test-group" });
  await consumer.connect();
  await consumer.subscribe({ topic: "order.created", fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ message }) => {
      console.log(
        "received ✅",
        message.key?.toString(),
        message.value?.toString(),
      );
    },
  });
}

main().catch(console.error);
