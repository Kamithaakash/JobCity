---
description: Core engineering rules, design patterns, memory optimization, and project guardrails for JobCity.com.lk.
---

# AGENTS.md — JobCity.com.lk Engineering Rules

These rules apply to every file and session in this repository.

## 1. Project Identity & Sources of Truth
- **Brand & Domain:** `JobCity.com.lk` (`jobcity.com.lk`). Never use `JobLanka` or `jobs.com.lk` in new code, UI, metadata, or docs.
- **Sources of Truth:** Read `docs/MASTER_PLAN.md`, `docs/DECISIONS.md`, `docs/SRS_CHANGELOG.md`, and `JobLanka_SRS_v1.0.pdf` before making architectural or scope changes.
- **Skills:** Before working in a domain (SEO, AdSense, JobPosting schema, Next.js SEO, Security, Automation, Testing, Architecture & Design Patterns, etc.), load the matching `.agent/skills/<name>/SKILL.md`.

## 2. Software Design Patterns (Mandatory)
Use proven design patterns to keep the codebase modular, portable, testable, and memory-efficient. Do not over-engineer trivial code, and do not copy-paste logic across routes or collectors.
- **Repository Pattern:** Encapsulate all Drizzle ORM queries in `apps/web/src/repositories/`. Route handlers and Server Components must never write ad-hoc SQL or scatter raw DB queries.
- **Adapter Pattern (SRS §8.2, NFR-05):** Isolate external providers behind interfaces (`src/adapters/` in web, `scraper/adapters/` in Python): database, cache, Gemini AI, email, payment gateway, Indexing API, analytics.
- **Strategy Pattern:** Use interchangeable strategies for scraper collectors (RSS, HTML, API), deduplication checks, and content normalizers.
- **Factory / Registry Pattern:** Instantiate collectors, ad slot components, and future payment/email adapters via typed registries rather than sprawling `if/else` chains.
- **Facade / Service Layer:** Coordinate multi-step workflows (e.g., publish/expire job: DB transaction + audit log + cache tag revalidation + outbox event) in `src/services/`. Keep route handlers thin.
- **Chain of Responsibility / Pipeline:** Structure ingestion and extraction as explicit stages: authenticate → validate schema → sanitize → deduplicate → persist pending.
- **Transactional Outbox:** Record asynchronous side effects (sitemap/tag revalidation, alerts, optional Indexing API) in `outbox_events` so retries are idempotent and failures never corrupt state.
- **Circuit Breaker & Bounded Retry:** Wrap scraper HTTP calls and Gemini API calls with timeouts, exponential backoff + jitter, and safe degradation (SRS NFR-02, NFR-08).

See `.agent/skills/architecture-and-design-patterns/SKILL.md` for full implementation guidance.

## 3. Memory & Performance Optimization
Target runtime constraints: **Cloudflare Workers (128 MB RAM, strict CPU budget)**, **Neon serverless PostgreSQL**, and **Sri Lankan mobile 4G devices**.
- **No Unbounded Memory Growth:** Never cache unbounded maps/arrays in module scope. Never run `SELECT *` without a hard `LIMIT`. Project only required columns.
- **Streaming & Generators:** Use Python generators (`yield`) in scraper collectors so pages are processed one by one rather than buffered in memory. Split XML sitemaps at ≤ 10,000 URLs.
- **Server-First Rendering:** Default to React Server Components. Keep `'use client'` at the smallest interactive leaf. Dynamically import heavy admin-only components.
- **Request Deduplication & Caching:** Deduplicate DB reads between `generateMetadata` and page rendering with `React.cache()`. Use edge caching + tag revalidation (`revalidateTag`) on publish/update/expire.
- **Prevent Client Memory Leaks:** Always clean up `AbortController`, timers, event listeners, and observers in `useEffect`. Avoid N+1 DB queries (batch or join).

## 4. Professional Web Development Standards
- **TypeScript Strictness:** `strict: true`, `noUncheckedIndexedAccess: true`, no `any`. Validate every external boundary (HTTP, env, DB JSON, AI output) with Zod (TS) or Pydantic (Python).
- **Security by Default (SRS SEC-01..22):** Never commit secrets; never trust scraped or AI-generated HTML (escape/sanitize); parameterize all queries; verify auth/roles server-side on every admin action; verify HMAC signatures on ingestion and webhooks.
- **Accessibility & UX:** Semantic HTML, WCAG 2.2 AA, mobile-first layouts, keyboard navigation, clear visual separation between organic jobs, featured jobs, and advertisements.
- **Verification & Docs:** Every feature requires automated tests (Vitest, pytest, and/or Playwright) mapped to SRS/plan IDs, plus updates to relevant `docs/*.md` and `.env.example`.

## 5. Strict Guardrails
1. **Figma before UI:** Do not build frontend UI screens until the corresponding Figma design is approved (backend/DB/scraper work may run in parallel per D7).
2. **Never fabricate vacancy data:** Unknown fields remain `null` / "Not provided" (FR-PUB-09, FR-LIF-04).
3. **Human approval gate:** Scrapers submit `PENDING` only; only an authorized admin publishes (FR-ADM-06).
4. **Cost control:** Never enable paid services, billing, or payment collection without explicit owner approval (SRS §14.4).
5. **Honesty:** Never claim a Figma file, test run, or compliance check succeeded unless verified.
