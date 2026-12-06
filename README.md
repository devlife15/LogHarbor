<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dashboard/public/logo.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/logo-light.svg" />
  <img alt="LogHarbor" src="./dashboard/public/logo.svg" width="52" />
</picture>

# LogHarbor

**Structured log ingestion, durable event pipelines, and error observability built for modern TypeScript teams.**

[![Next.js](https://img.shields.io/badge/Next.js-16-0A0A0B?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org)
[![NestJS](https://img.shields.io/badge/NestJS-12-0A0A0B?style=flat-square&logo=nestjs&logoColor=E0234E)](https://nestjs.com)
[![ClickHouse](https://img.shields.io/badge/ClickHouse-25.7-0A0A0B?style=flat-square&logo=clickhouse&logoColor=FFCC01)](https://clickhouse.com)
[![NATS JetStream](https://img.shields.io/badge/NATS-JetStream-0A0A0B?style=flat-square&logo=natsdotio&logoColor=27AAE1)](https://nats.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-0A0A0B?style=flat-square&logo=postgresql&logoColor=4169E1)](https://www.postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-0A0A0B?style=flat-square&logo=redis&logoColor=DC382D)](https://redis.io)

</div>

---

## Overview

**LogHarbor** is a developer-first observability platform built to give application teams a fast, dependable path from raw runtime events to root cause, without the operational overhead of heavyweight enterprise stacks.

Instrument your Next.js or Node.js services with a lightweight batching SDK, authenticate ingestion at the edge with sub-millisecond cached key verification, buffer bursts durably through NATS JetStream, and store query-ready telemetry in ClickHouse. Everything surfaces in a distraction-free, keyboard-first dark console.

---

## Why LogHarbor

- **Resilient, non-blocking SDK (`logharbor-next`):** Buffers structured logs in a bounded in-memory queue, flushes by batch threshold or interval, retries transient `5xx`/`429` failures with exponential backoff, supports `keepalive` + graceful process shutdown, and never crashes the host application.
- **Strict control-plane vs. data-plane security:** Dashboard sessions authenticate with short-lived Clerk JWTs (`ClerkAuthGuard`), while ingestion endpoints accept only scoped `x-api-key` credentials (`ApiKeyAuthGuard`). Leaked ingestion keys can never mint, revoke, or manage account credentials.
- **3-tier API key verification:** Keys follow a split `LH_<keyId>_<secret>` format hashed at rest with **Argon2id** in PostgreSQL and verified on hot paths via a shared **L1 in-memory LRU → L2 Redis (HMAC-SHA256 digest)** waterfall with digest-scoped negative caching and debounced `last_used` tracking.
- **Durable asynchronous ingestion:** Incoming log batches are buffered in a file-backed **NATS JetStream** workqueue stream (`LH_LOGS`) with explicit manual acknowledgements, decoupling HTTP ingestion latency from analytical storage writes.
- **Columnar analytics storage:** Events land in **ClickHouse** (`MergeTree` with `LowCardinality` columns, monthly partitions, and automatic 30-day TTL retention) for fast time-range and severity filtering.
- **Focused dark console:** Built from scratch around a monochrome obsidian hairline design system featuring keyboard navigation (`⌘K`), dense telemetry tables, one-time secret reveal modals, and semantic color reserved strictly for signal.

---

## Architecture

```text
Instrumented App (Next.js / Node.js)
        │
        │  logharbor-next SDK (bounded buffer, batching, retries)
        │  POST /api/v1/logs/send   [x-api-key: LH_<keyId>_<secret>]
        ▼
┌────────────────────────────────────────────────────────────────┐
│                     NestJS API (services/)                     │
│                                                                │
│  Data Plane: ApiKeyAuthGuard      Control Plane: ClerkAuthGuard│
│    L1 LRU -> L2 Redis -> L3 PG       Clerk JWT verification    │
│    (HMAC digest)   (Argon2id)        (Dashboard management)    │
│             │                                   │              │
│             ▼                                   ▼              │
│     NATS JetStream (LH_LOGS)             PostgreSQL (Neon)     │
│     workqueue · file storage             API keys & metadata   │
│             │                                                  │
│             ▼                                                  │
│     JetStream Workers (manual ack)                             │
│             │                                                  │
│             ▼                                                  │
│     ClickHouse (logs.events · MergeTree · 30d TTL)             │
└────────────────────────────────────────────────────────────────┘
                                │
                                ▼
             Next.js Console (dashboard/ · :3001)
             API Keys · Logs Explorer · Live Stream · Alerts
```

---

## Repository Structure

| Path                                            | Package            | Description                                                                                                               |
| ----------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| [`services/`](./services)                       | NestJS 12 API      | Control-plane APIs, separated auth guards, Redis/LRU caching, NATS JetStream, ClickHouse schema & workers, Docker Compose |
| [`dashboard/`](./dashboard)                     | Next.js 16 Console | Dark-only Obsidian Hairline observability console (`localhost:3001`) + `/design-system` workbench                         |
| [`sdks/logharbor-next/`](./sdks/logharbor-next) | TypeScript SDK     | Dual ESM/CJS batching transport and structured logger for Next.js & Node.js                                               |
| [`landing-page/`](./landing-page)               | Next.js 16 Site    | Marketing site & Clerk sign-in/sign-up portal (`localhost:3000`)                                                          |
| [`docs/`](./docs)                               | Engineering Docs   | Progressive architecture notes, data flows, failure modes, and ADRs                                                       |

---

## Local Development

### Prerequisites

- **Node.js** `>= 20`
- **Docker** & **Docker Compose**
- **PostgreSQL** connection string (Neon or local Postgres)
- **Clerk** application keys (for dashboard & landing-page authentication)

### 1. Start Local Infrastructure

Spin up **Redis 7**, **ClickHouse 25.7**, **CH-UI** (ClickHouse browser studio), and **NATS 2.10** (JetStream enabled):

```bash
cd services
docker compose up -d
```

| Service                   | Port            | Endpoint                    |
| ------------------------- | --------------- | --------------------------- |
| Redis 7                   | `6379`          | `localhost:6379`            |
| ClickHouse HTTP / Native  | `8123` / `9000` | `http://localhost:8123`     |
| CH-UI (ClickHouse Studio) | `3488`          | `http://localhost:3488`     |
| NATS Client / Monitor     | `4222` / `8222` | `http://localhost:8222/jsz` |

### 2. Configure Environment Variables

Create `.env` files in each package (never commit secrets):

**`services/.env`**

```env
PORT=8080
DATABASE_URL=postgresql://...
CLERK_SECRET_KEY=sk_test_...
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=logharbor
REDIS_DB=0
REDIS_KEY_SECRET=your-32-byte-hmac-secret
CLICKHOUSE_URL=http://localhost:8123
CLICKHOUSE_USER=default
CLICKHOUSE_PASSWORD=logharbor
CLICKHOUSE_DB=logs
NATS_URL=nats://localhost:4222
```

**`dashboard/.env`**

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_SERVER_URI=http://localhost:8080/api/v1
```

**`landing-page/.env`**

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
```

### 3. Run Database Migrations & Start Services

```bash
# Backend API (http://localhost:8080/api/v1)
cd services
npm install
npm run db:migrate
npm run start:dev
```

```bash
# Observability Console (http://localhost:3001)
cd dashboard
npm install
npm run dev
```

```bash
# Landing Page & Auth Portal (http://localhost:3000)
cd landing-page
npm install
npm run dev
```

```bash
# TypeScript SDK (build ESM + CJS + types)
cd sdks/logharbor-next
npm install
npm run build
```

---

## Security Model

- **Zero plaintext API keys at rest:** Raw secrets (`LH_<32-hex-keyId>_<256-bit-secret>`) are returned once at creation and stored as **Argon2id** hashes (`64 MiB`, `timeCost: 3`) in PostgreSQL.
- **No plaintext secrets in cache:** L1 LRU and L2 Redis store only keyed **HMAC-SHA256** digests (`REDIS_KEY_SECRET`).
- **Digest-scoped negative caching:** Failed key lookups are cached under `lh:api_key:invalid:v1:<keyId>:<digest>` (60s TTL) to blunt replay traffic without allowing an attacker to poison a `keyId` and lock out legitimate owners.
- **Tenant-scoped lookups:** Control-plane endpoints enforce ownership in PostgreSQL before serving cached Redis metadata.

---

## Roadmap

- [x] Monorepo architecture (`services/`, `dashboard/`, `landing-page/`, `sdks/logharbor-next/`)
- [x] Separated `ClerkAuthGuard` (control plane) & `ApiKeyAuthGuard` (3-tier LRU → Redis → Postgres waterfall)
- [x] Full API key management lifecycle (create, one-time reveal, list, revoke, regenerate, cache invalidation)
- [x] Obsidian Hairline dark design system, collapsible inset `AppShell`, and `⌘K` command palette
- [x] Local Docker stack (Redis 7, ClickHouse 25.7, CH-UI, NATS 2.10 JetStream) & ClickHouse `logs.events` schema
- [ ] `logharbor-next` SDK logger API & Next.js integration
- [ ] Log ingestion endpoint (`POST /api/v1/logs/send`) & JetStream → ClickHouse batch worker
- [ ] Log Explorer query API, filtering, and real-time SSE tail in the console
- [ ] Alert rules, webhook delivery (Slack / Discord / custom), and usage quotas
- [ ] Error fingerprinting & Sentry-style issue grouping

---

## Documentation

Detailed engineering notes, end-to-end request flows, failure-mode analyses, and Architecture Decision Records (ADRs) are maintained in [`docs/INTERVIEW_NOTES.md`](./docs/INTERVIEW_NOTES.md).

---

## License

MIT
