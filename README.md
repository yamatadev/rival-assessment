# Rival Assessment — Secure Blog Platform

A production-ready, full-stack blog platform built with **NestJS + PostgreSQL** (backend) and **Next.js 15** (frontend).

---

## Live Deployment

| Service | Platform | URL |
|---------|----------|-----|
| Frontend | Vercel | _your Vercel URL_ |
| Backend API | Railway | _your Railway URL_ |
| Database | Neon (PostgreSQL) | — |
| Job Queue | Redis (Railway) | — |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS |
| Backend | NestJS, TypeScript strict |
| Database | PostgreSQL via Neon (prod) / Docker (local) |
| ORM | Prisma |
| Auth | JWT (access 15 min + refresh 7 d), bcrypt 12 rounds |
| Job Queue | BullMQ + Redis |
| Logging | nestjs-pino (structured JSON) |
| Rate Limiting | @nestjs/throttler |

---

## Local Development

### Prerequisites
- Node.js 20+
- Docker & Docker Compose

### 1. Start Infrastructure
```bash
docker compose up -d
```
Starts **PostgreSQL 16** on port **5434** and **Redis 7** on port **6379**.

### 2. Backend
```bash
cd backend
cp .env.example .env     # then fill in secrets
npm install
npm run prisma:generate
npm run prisma:migrate:dev -- --name init
npm run start:dev
```
API runs on **http://localhost:3001**

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:3001
npm install
npm run dev
```
App runs on **http://localhost:3000**

---

## Production Deployment

### Frontend — Vercel
1. Import the repo into Vercel
2. Set root directory to `frontend`
3. Add environment variable: `NEXT_PUBLIC_API_URL=<your Railway backend URL>`

### Backend — Railway
1. Create a new Railway project and add the repo
2. Set root directory to `backend`
3. Add environment variables (see table below)
4. Railway auto-runs `npm run build && npm run start:prod`

### Database — Neon
1. Create a Neon project (free tier is sufficient for the assessment)
2. Copy the **pooled** connection string into `DATABASE_URL`
3. Run `npm run prisma:migrate:deploy` from the backend on first deploy

### Redis — Railway
Add a Redis plugin to the Railway project; it auto-injects `REDIS_URL` (or set `REDIS_HOST` / `REDIS_PORT` manually).

---

## Architecture

```
rival-assessment/
├── docker-compose.yml        # Local: Postgres 16 + Redis 7
├── backend/                  # NestJS API
│   ├── prisma/schema.prisma  # Database schema
│   └── src/
│       ├── auth/             # JWT + refresh token auth
│       ├── blogs/            # Blog CRUD + BullMQ processor
│       ├── comments/         # Comment CRUD
│       ├── likes/            # Like/unlike (unique constraint)
│       ├── upload/           # Cover image upload (Multer)
│       ├── public/           # Public feed + blog by slug (N+1 safe)
│       ├── users/            # User service
│       └── prisma/           # Global Prisma singleton
└── frontend/                 # Next.js 15 (App Router)
    └── src/
        ├── app/
        │   ├── (auth)/       # Login + Register pages
        │   ├── (dashboard)/  # Protected dashboard + CRUD
        │   ├── feed/         # Paginated public feed (Server Component)
        │   └── blog/[slug]/  # Blog detail (Server Component + client islands)
        ├── components/       # Shared UI components
        └── lib/              # Axios client + AuthContext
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
| `POST` | `/blogs/:id/like` | Like a post → `{ liked, likeCount }` |
| `DELETE` | `/blogs/:id/like` | Unlike a post → `{ liked, likeCount }` |
| `POST` | `/blogs/:id/comments` | Add comment |
| `POST` | `/upload/image` | Upload cover image |

### Public
| Method | Path | Description | Rate Limit |
|--------|------|-------------|-----------|
| `GET` | `/public/feed` | Paginated published posts | 60/min |
| `GET` | `/public/blogs/:slug` | Post detail (optional auth for `hasLiked`) | 60/min |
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
- **Refresh token flow** — Frontend handles 401 with token refresh + queue of failed requests, preventing multiple simultaneous refresh calls.

---

## Scaling to 1 Million Users

The current implementation is intentionally simple and correct. Here is a concrete path to scaling it.

### 1. Database

The single biggest bottleneck at scale is the database. The first steps are:

- **Read replicas** — Route all `SELECT` queries (feed, blog detail) to one or more read replicas. Prisma supports this natively with `datasourceUrl` per query. The write path (create/update/delete) stays on the primary.
- **Connection pooling** — At high concurrency, each NestJS pod opens its own connections. Add **PgBouncer** (or use Neon's built-in pooling) to cap connections at the DB level and multiplex thousands of app connections onto a small pool.
- **Indexes** — Add a composite index on `Blog(isPublished, createdAt DESC)` so the feed query uses an index scan instead of a sequential scan as the table grows past millions of rows.

### 2. Caching

Most reads are for public content that changes infrequently:

- **Feed cache** — Store the first few pages of the public feed in Redis with a 30-second TTL. At 1M users, the feed endpoint would be hit thousands of times per second; a cache miss rate of even 1% dramatically reduces DB load.
- **Blog detail cache** — Cache individual blog pages by slug (TTL 5 min). Invalidate on publish/update.
- **CDN** — Put a CDN (Cloudflare, Vercel Edge) in front of the frontend. Blog detail pages rendered by Next.js Server Components are perfect candidates for CDN edge caching with `Cache-Control: s-maxage=60`.

### 3. Pagination

The current offset pagination (`OFFSET N LIMIT 10`) degrades as the table grows because PostgreSQL must scan and discard N rows on every page request. At 1M posts, page 50,000 becomes very slow. The fix is **cursor-based pagination** using `(createdAt, id)` as a stable cursor — the query always starts from a known point in the index, so performance is constant regardless of page depth.

### 4. Horizontal Scaling

NestJS is stateless (JWT auth, Redis-backed jobs) so the API tier can scale horizontally with zero changes:

- Deploy multiple Railway/Kubernetes pods behind a load balancer.
- BullMQ workers can run as separate pods that consume from the same Redis queue — work is distributed automatically.
- The only shared state is PostgreSQL (handled by read replicas + pooling) and Redis (already a shared service).

### 5. Auth & Token Revocation

Stateless JWTs cannot be revoked mid-flight. At scale with security requirements:

- Maintain a **Redis blocklist** keyed by JWT `jti` (unique token ID). On logout or password change, add the `jti` to the blocklist with a TTL matching the token's remaining lifetime. The JWT middleware checks the blocklist on every request — a single Redis `GET` is ~0.1ms.
- **Refresh token rotation** — Store a hash of the refresh token in the DB and invalidate it on use. This prevents replay attacks if a refresh token is stolen.

### 6. Media & Storage

Cover images are currently uploaded to the Railway filesystem, which is ephemeral and not CDN-backed:

- Move image storage to **S3** (or Cloudflare R2 for zero egress cost).
- Serve images from a **CDN** so assets are delivered from edge nodes close to users.
- Add image optimization (resize, convert to WebP) via a background job or an on-the-fly transform service (e.g. Cloudflare Images).

### 7. Search

At 1M posts, the feed needs more than just time-sorted pagination:

- Add full-text search. For PostgreSQL at moderate scale, `tsvector` columns with GiST indexes are sufficient.
- At higher scale, a dedicated search engine (**Typesense** or **Meilisearch**) indexed via BullMQ jobs on publish events gives sub-10ms search latency.

### 8. Observability

`pino` logs alone are insufficient at scale:

- Add **OpenTelemetry** tracing (traces propagated across the API and workers) to pinpoint slow paths.
- Ship logs + traces to **Grafana Cloud** or **Datadog**.
- Add Prometheus metrics (request rate, queue depth, DB query time) with alerting on SLA breaches.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (pooled for prod) |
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
- **Markdown rendering** — Render blog content as Markdown (e.g. `react-markdown`) instead of plain text, which would make the platform feel much more like a real blogging tool.
- **Comment deletion** — Allow authors to delete their own comments; allow blog owners to moderate comments on their posts.
- **User profiles** — Display name + bio fields on the User model; public profile pages listing all published posts.
- **Search** — Full-text search via PostgreSQL `tsvector` for small scale, or Typesense/Meilisearch for larger deployments.
- **Email notifications** — Notify authors when their post receives a comment or like (BullMQ + a transactional email provider like Resend).

### Developer Experience
- **End-to-end tests** — Add Playwright tests covering the critical user journey: register → create post → publish → like → comment.
- **OpenAPI docs** — Add `@nestjs/swagger` decorators so the API is self-documenting.
- **CI pipeline** — GitHub Actions workflow: lint, typecheck, unit tests, and build on every PR.
