---
name: architecture-and-design-patterns
description: >-
  Software design patterns, memory optimization, and professional web engineering standards
  for JobCity.com.lk (Next.js App Router, Cloudflare Workers, Neon PostgreSQL/Drizzle, and
  Python 3.12+ scraper). Use this skill when designing modules, structuring layers,
  writing repositories/services/adapters, optimizing memory or query performance, or
  refactoring code. Activate for SRS §8, NFR-01..NFR-08.
---

# Architecture, Design Patterns & Memory Optimization (JobCity.com.lk)

## Activation criteria
- Scaffolding `apps/web` or `scraper/`, adding a new domain module, integrating a third-party
  provider, refactoring duplicated logic, or investigating memory/CPU/latency bottlenecks.

## Layered architecture (clean boundaries)
```text
apps/web/src/
├── app/            # Thin Route Handlers & Server Components (HTTP/UI only)
├── services/       # Business workflows / Use-Cases (Facade, transactions, outbox)
├── repositories/   # Drizzle ORM data access (Repository pattern, column projection)
├── adapters/       # External providers behind interfaces (Gemini, Cache, Email, Payments, GSC)
├── domain/         # Pure types, Zod schemas, business rules (zero framework imports)
└── lib/            # Shared pure utilities (SEO, sanitization, crypto/HMAC, logging)

scraper/
├── collectors/     # Strategy + Factory registry per approved source (generators)
├── extractors/     # Gemini adapter + Pydantic validators
├── pipeline/       # Chain of Responsibility (fetch -> normalize -> dedupe -> extract -> ingest)
└── clients/        # Signed HTTP ingestion client with retry + circuit breaker
```

## Design pattern catalog (when & how to use)
| Pattern | Where in JobCity.com.lk | Benefit |
|---|---|---|
| **Repository** | `JobRepository`, `CompanyRepository`, `PromotionRepository` | Isolates Drizzle SQL, enforces `status = PUBLISHED` on public reads, makes services unit-testable |
| **Adapter** | Cache (KV/R2), Email, Payment Gateway, Search Console, Gemini | Prevents vendor lock-in (SRS §8.2, NFR-05); trivial to mock in tests |
| **Strategy** | Scraper parsers (RSS/HTML/API), deduplicators (URL/hash/trigram), sorters | Swap or extend behavior without modifying core pipeline (Open/Closed principle) |
| **Factory / Registry** | `CollectorRegistry.create(sourceType)`, `AdSlotFactory` | Eliminates giant `switch`/`if-else` blocks; enforces typed config |
| **Facade (Service)** | `JobLifecycleService.publish(id, actor)` | Single transactional entry point for DB update + audit log + `outbox_events` + `revalidateTag` |
| **Chain of Responsibility** | Ingestion & scraper pipelines | Composable stages with clear early exits (reject invalid signature/schema/duplicate) |
| **Transactional Outbox** | `outbox_events` table | Reliable, idempotent retries for cache invalidation, alerts, and optional Indexing API |
| **Singleton / Scoped Client** | Drizzle/Neon HTTP client, Pino/structured logger, Zod env config | Avoids re-allocating clients/parsers per request inside a Worker isolate |
| **Circuit Breaker + Backoff** | Scraper HTTP fetches & Gemini API calls | Stops cascading failures on provider outages; degrades gracefully (NFR-02) |
| **Flyweight / Memoization** | Shared immutable lookup tables (25 SL districts, job categories) | Cuts repeated allocations and DB hits |

## Memory & runtime optimization step-by-step
1. **Cloudflare Workers isolate budget (128 MB RAM):**
   - Never store unbounded `Map`/`Set`/arrays in module scope (they persist across requests and leak memory).
   - Always project only needed columns (`db.select({ id: jobs.id, title: jobs.title, ... })`) — never fetch `raw_content` on public queries.
   - Enforce hard `LIMIT` (max 50/page) and prefer keyset/cursor pagination on large tables.
   - Split sitemaps at ≤ 10,000 URLs and stream or generate bounded chunks.
2. **Database & query efficiency:**
   - Deduplicate identical reads within one request using `React.cache()`.
   - Prevent N+1 queries with explicit `JOIN`s or batched `inArray(...)` lookups.
   - Use composite indexes `(status, published_at DESC)` and GIN `tsvector` for search.
   - Keep Neon connections serverless-safe (Neon HTTP/WebSocket driver; no long-lived idle TCP pools in Workers).
3. **Frontend memory & bundle discipline:**
   - Default to Server Components; mark `'use client'` only on leaf interactive controls.
   - Use `next/dynamic` for heavy admin-only UI (charts, rich text editors).
   - Clean up `AbortController`, timers, `ResizeObserver`/`IntersectionObserver`, and listeners in `useEffect` returns.
   - Never pass giant `raw_content` blobs in RSC props to Client Components.
4. **Python scraper memory discipline:**
   - Yield items via generators (`Iterator[RawVacancy]`) instead of accumulating full HTML pages in lists.
   - Enforce response `max_bytes` before reading body; close HTTP sessions (`with httpx.Client()`).
   - Truncate/clean HTML to relevant announcement text before sending to Gemini (saves memory and API tokens).

## Professional web development practices
- **SOLID & Clean Code:** Small cohesive functions, pure domain logic separated from I/O, explicit naming.
- **Type Safety:** TypeScript `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes`, zero `any`. Python type hints checked with `mypy`/`ruff`.
- **Typed Error Handling:** Domain errors (`NotFoundError`, `UnauthorizedError`, `ValidationError`) mapped cleanly at the HTTP boundary to consistent JSON error payloads (SRS §6.3, SEC-22).
- **Twelve-Factor Config:** Validate all env vars once at startup with Zod/Pydantic; fail fast on misconfiguration.
- **Immutability & Idempotency:** All ingestion, cron, and webhook handlers must be safe to replay.
- **Observability:** Structured JSON logs with correlation/request IDs; zero PII or secrets in logs.

## Common mistakes
- Over-engineering with unnecessary abstraction layers (e.g., interfaces with 1 implementation that never changes and isn't an external boundary).
- Caching request-scoped or user-scoped data in module-level globals on Cloudflare Workers (causes memory leaks and cross-user data leaks).
- Fetching full `jobs.*` (including `raw_content`) into public list views.
- Putting business rules directly in Next.js `page.tsx` or `route.ts` files instead of `services/`.
- Loading entire scraped RSS/HTML batches into RAM before validating.

## Testing requirements
- Unit tests for domain rules, strategies, factories, and services using in-memory/mocked repositories and adapters.
- Repository integration tests verifying column projection (e.g. `raw_content` absent from public DTOs) and `LIMIT` bounds.
- Python pytest verifying generator streaming, max-size caps, retry/backoff, and circuit-breaker behavior.
- Bundle size check (`@next/bundle-analyzer`) and `tsc --noEmit` / `ruff` / `mypy` in CI.

## Official documentation
- https://refactoring.guru/design-patterns (Design Patterns reference)
- https://developers.cloudflare.com/workers/platform/limits/ (Workers memory & CPU limits)
- https://nextjs.org/docs/app/getting-started/server-and-client-components
- https://orm.drizzle.team/docs/goodies
- https://neon.tech/docs/serverless/serverless-driver
- https://docs.python.org/3/howto/functional.html#generators
