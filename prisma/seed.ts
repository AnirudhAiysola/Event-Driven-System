import { prisma } from "../src/db.js";

async function main() {
  await prisma.order.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: {
      id: "11111111-1111-1111-1111-111111111111",
      email: "alice@test.com",
      name: "Alice",
    },
  });

  await prisma.user.create({
    data: {
      id: "22222222-2222-2222-2222-222222222222",
      email: "bob@test.com",
      name: "Bob",
    },
  });

  await prisma.event.createMany({
    data: [
      {
        id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
        title: "Rock Show",
        startsAt: new Date("2026-09-01T20:00:00Z"),
        total: 100,
        available: 100,
        organizerId: alice.id,
      },
      {
        id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        title: "Jazz Night",
        startsAt: new Date("2026-09-15T19:00:00Z"),
        total: 50,
        available: 50,
        organizerId: alice.id,
      },
      {
        id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
        title: "Last Ticket Test",
        startsAt: new Date("2026-10-01T18:00:00Z"),
        total: 1,
        available: 1,
        organizerId: alice.id,
      },
    ],
  });

  console.log(`
seeded ✅

users:
  alice  11111111-1111-1111-1111-111111111111
  bob    22222222-2222-2222-2222-222222222222

events:
  Rock Show         aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa   100 tickets
  Jazz Night        bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb    50 tickets
  Last Ticket Test  cccccccc-cccc-cccc-cccc-cccccccccccc     1 ticket
`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
