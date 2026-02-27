# Rival Assessment — Secure Blog Platform

A production-ready, full-stack blog platform built with NestJS + PostgreSQL (backend) and Next.js 15 (frontend).

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker & Docker Compose

### 1. Start Infrastructure
```bash
docker compose up -d
```
This starts **PostgreSQL 16** on port **5434** (mapped from 5432 inside the container) and **Redis 7** on port 6379.

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate:dev -- --name init
npm run start:dev
```
Backend runs on **http://localhost:3001**

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Frontend runs on **http://localhost:3000**

---

## Architecture

```
rival-assessment/
├── docker-compose.yml        # Postgres 16 + Redis 7
├── backend/                  # NestJS API
│   ├── prisma/schema.prisma  # Database schema
│   └── src/
│       ├── auth/             # JWT + refresh token auth
│       ├── blogs/            # Blog CRUD + BullMQ processor
│       ├── comments/         # Comment CRUD
│       ├── likes/            # Like/unlike with optimistic constraint
│       ├── public/           # Public feed + blog by slug (N+1 safe)
│       ├── users/            # User service
│       └── prisma/           # Global Prisma singleton
└── frontend/                 # Next.js 15 (App Router)
    └── src/
        ├── app/              # Route segments
        │   ├── (auth)/       # Login + Register pages
        │   ├── (dashboard)/  # Protected dashboard + CRUD
        │   ├── feed/         # Paginated public feed (Server Component)
        │   └── blog/[slug]/  # Blog detail (Server Component + client islands)
        ├── components/       # Shared UI components
        └── lib/              # API client + AuthContext
```

---

## API Endpoints

### Auth
| Method | Path | Description | Rate Limit |
|--------|------|-------------|-----------|
| `POST` | `/auth/register` | Create account | 10/min |
| `POST` | `/auth/login` | Get JWT tokens | 10/min |
| `POST` | `/auth/refresh` | Refresh access token | 10/min |

### Protected (Bearer token required)
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/blogs` | Create blog post |
| `GET` | `/blogs` | List my posts |
| `GET` | `/blogs/:id` | Get my post by ID |
| `PATCH` | `/blogs/:id` | Update post (owner only) |
| `DELETE` | `/blogs/:id` | Delete post (owner only) |
| `POST` | `/blogs/:id/like` | Like a post |
| `DELETE` | `/blogs/:id/like` | Unlike a post |
| `POST` | `/blogs/:id/comments` | Add comment |

### Public
| Method | Path | Description | Rate Limit |
|--------|------|-------------|-----------|
| `GET` | `/public/feed` | Paginated published posts | 60/min |
| `GET` | `/public/blogs/:slug` | Post detail (optional auth) | 60/min |
| `GET` | `/blogs/:id/comments` | Post comments | 60/min |

---

## Key Design Decisions & Tradeoffs

### Security
- **bcrypt (12 rounds)** — Resistant to GPU attacks. Higher cost vs faster login (acceptable at scale with caching).
- **Stateless JWT** — No token storage in DB; simple and scalable. Tradeoff: cannot instantly revoke tokens (refresh window = 7d).
- **DTOs + class-validator** — Input sanitization at API boundary. `whitelist: true` strips unknown fields, `forbidNonWhitelisted: true` rejects them with 400.
- **Ownership guards** — `findOwned()` combines `findUnique + userId check` to prevent IDOR with a single DB query.
- **DB unique constraint on likes** — `@@unique([userId, blogId])` prevents race conditions from concurrent requests; handled with Prisma's `P2002` error code.
- **No passwordHash in responses** — User select always excludes the hash field.

### Performance
- **Prisma `_count`** — Used in feed query to avoid N+1 on likes/comments counts.
- **Paginated feed** — Offset pagination with configurable `limit` (max 50). Cursor-based pagination would be better at very high volume.
- **Global PrismaModule** — Singleton client with connection pooling via `@Global()`.
- **Server Components for public pages** — Feed and blog detail rendered on server for better TTFB and SEO.

### Async Processing
- **BullMQ + Redis** — Blog summary is generated async when a post is published. HTTP response is not blocked. Failed jobs are retried automatically by BullMQ.
- **Summary = first 200 chars** — Simple but sufficient for the assessment. A production system would use NLP/LLM summarization.

### Reliability
- **Structured logging** — `nestjs-pino` emits structured JSON logs in production, human-readable via `pino-pretty` in dev.
- **Rate limiting** — Global 60 req/min via `@nestjs/throttler`; auth endpoints throttled to 10/min.
- **Refresh token flow** — Frontend handles 401 with token refresh + queue of failed requests.

---

## Scaling to 1 Million Users

| Concern | Current | At Scale |
|---------|---------|----------|
| **DB reads** | Single PostgreSQL | Read replicas + PgBouncer for connection pooling |
| **Caching** | None | Redis cache for feed (TTL 30s), blog detail (TTL 5min) |
| **Pagination** | Offset (simple) | Cursor-based pagination to avoid large offsets |
| **Auth** | Stateless JWT | Same, but add Redis blocklist for immediate revocation |
| **Slugs** | nanoid(6) suffix | Increase to nanoid(10) to reduce collision probability |
| **Jobs** | Single BullMQ worker | Multiple worker instances with BullMQ auto-distribution |
| **Media** | None | CDN + S3 for images, serve from edge |
| **Search** | DB LIKE (not implemented) | Elasticsearch or Typesense for full-text |
| **Infra** | Single process | Kubernetes + horizontal pod autoscaling |
| **Monitoring** | Pino logs | OpenTelemetry traces + Grafana/Datadog |

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Access token secret (min 32 chars) |
| `JWT_REFRESH_SECRET` | Refresh token secret (min 32 chars) |
| `JWT_EXPIRY` | Access token TTL (default: `15m`) |
| `JWT_REFRESH_EXPIRY` | Refresh token TTL (default: `7d`) |
| `REDIS_HOST` | Redis hostname |
| `REDIS_PORT` | Redis port |
| `PORT` | API server port (default: `3001`) |
| `FRONTEND_URL` | CORS allowed origin |

### Frontend (`frontend/.env.local`)
| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL |

---

## What I Would Improve

Given more time, here is what I would tackle next:

### Security
- **Refresh token rotation** — Store refresh token hash in DB and invalidate on use, preventing replay attacks if a token is stolen. Currently refresh tokens are long-lived stateless JWTs.
- **Immediate token revocation** — Add a Redis blocklist keyed by JWT `jti` so compromised access tokens can be invalidated within their 15-minute window.
- **Helmet + CSP headers** — Add `@nestjs/helmet` with a strict Content-Security-Policy to mitigate XSS on the API side.

### Performance
- **Cursor-based pagination** — Replace offset pagination on the feed with cursor pagination (`createdAt` + `id` cursor) for stable, performant pagination at large row counts.
- **Redis feed cache** — Cache the first page of the public feed with a short TTL (30s). The feed is read-heavy and changes infrequently.
- **Database indexes** — Add composite index on `Blog(isPublished, createdAt DESC)` to accelerate the feed query as the table grows.

### Features
- **Markdown rendering** — Render blog content as Markdown (e.g. `react-markdown`) instead of plain `<pre>` text, which would make the platform feel much more like a real blogging tool.
- **Comment deletion** — Allow authors to delete their own comments; allow blog owners to moderate comments on their posts.
- **User profiles** — Display name + bio fields on the User model; public profile pages listing all published posts.
- **Search** — Full-text search via PostgreSQL `tsvector` for small scale, or Typesense/Meilisearch for larger deployments.
- **Email notifications** — Notify authors when their post receives a comment or like (BullMQ + a transactional email provider like Resend).

### Developer Experience
- **End-to-end tests** — Add Playwright tests covering the critical user journey: register → create post → publish → like → comment.
- **OpenAPI docs** — Add `@nestjs/swagger` decorators so the API is self-documenting. Useful for both frontend developers and external consumers.
- **CI pipeline** — GitHub Actions workflow: lint, typecheck, unit tests, and build on every PR.
