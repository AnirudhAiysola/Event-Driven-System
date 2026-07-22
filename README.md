# Ticketing Platform

A backend learning project exploring the hard parts of event-driven systems: **concurrency control, the outbox pattern, idempotent consumers, and delayed work** — built on a realistic ticket-selling domain where two people can try to buy the last ticket at the same instant.

Built with GraphQL, TypeScript, Prisma, PostgreSQL, and Kafka (Redpanda).

## What this project demonstrates

- **Race-free inventory** — concurrent purchases can't oversell. Reproduced the lost-update bug under load (21 orders for 1 ticket), then fixed it with row locking (`SELECT ... FOR UPDATE`) and an atomic conditional update.
- **N+1 elimination** — resolver-level N+1 fixed with DataLoader (per-request batching + dedup).
- **Reliable event publishing** — the **outbox pattern**: events are written to Postgres in the same transaction as the business change, then relayed to Kafka by a poller. Solves the dual-write problem.
- **At-least-once + idempotent consumers** — duplicates are accepted as unavoidable and swallowed via a `(consumer, eventId)` unique constraint (insert-and-catch, not check-then-act).
- **Hold expiry** — abandoned checkouts auto-release their tickets via a scheduled DB sweep using `FOR UPDATE SKIP LOCKED`, so a background job never blocks a paying customer and never deadlocks.

## Architecture

```
        GraphQL API (Apollo Server + TS)
                 |
        +--------+--------+
        |                 |
    Postgres          Redpanda (Kafka)
   (source of          (event log)
    truth + locks)          |
        |            +------+------+
        |            |             |
     sweeper     email consumer   (future consumers)
   (DB expiry)   (idempotent)
```

- **API** owns transactions and locks; writes an outbox row atomically with each order.
- **Poller** ships unpublished outbox rows to Kafka (keyed by `orderId` for per-order ordering).
- **Consumers** read from Kafka independently; each dedups its own processing.
- **Sweeper** expires abandoned holds directly against Postgres (Kafka has no native delayed delivery — a DB sweep is the right tool for time-based expiry).

## Tech stack

| Layer | Choice |
|---|---|
| API | Apollo Server 4, GraphQL |
| Language | TypeScript (Node.js, ESM, tsx) |
| ORM | Prisma |
| Database | PostgreSQL |
| Event log | Redpanda (Kafka-compatible) |
| Local infra | Docker Compose |

## Getting started

```bash
# 1. Start infrastructure (Postgres + Redpanda + console)
docker compose up -d

# 2. Install deps
npm install

# 3. Run migrations and generate the Prisma client
npx prisma migrate dev
npx prisma generate

# 4. Seed fixture data
npm run seed

# 5. Run the services (each in its own terminal)
npm run dev                        # GraphQL API      → http://localhost:4000
npx tsx src/poller.ts              # outbox → Kafka
npx tsx src/consumers/email.ts     # Kafka → email stub
npx tsx src/sweeper.ts             # hold expiry
```

- GraphQL sandbox: `http://localhost:4000`
- Redpanda console: `http://localhost:8080`

Set an `x-user-id` header to a seeded user id to authenticate mutations.

## Notes

This is a learning project — auth is stubbed (header-based), and the code favors clarity over completeness. See the `docs/` notes for a detailed writeup of every concept, decision, and tradeoff.

## License

MIT
