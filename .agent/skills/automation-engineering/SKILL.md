---
name: automation-engineering
description: >-
  Python scraper, Gemini extraction pipeline and scheduled automation for JobCity.com.lk. Use
  this skill when working in scraper/, .github/workflows/, the ingestion API, job expiry,
  featured-promotion expiry, sitemap/indexing refresh hooks, job-alert dispatch,
  analytics summaries, retries, idempotency, run logging or failure alerting.
  Activate for FR-SRC-*, FR-AI-*, FR-LIF-*, NFR-08, NFR-09.
---

# Automation Engineering (JobCity.com.lk)

## Activation criteria
- Any collector, extractor, scheduled workflow, cron route, or background task.

## Architecture boundaries (SRS §8.2)
- Scraper (Python 3.12+, GitHub Actions) → signed `POST /api/v1/internal/ingest` → job
  stored as `PENDING`. Scraper can **never** publish.
- Publishing happens only via an explicit admin action (FR-ADM-06), which then triggers
  publish side effects.

## Scheduled tasks
| Task | Runner | Schedule (UTC) | Idempotency key |
|---|---|---|---|
| Collect sources | GitHub Actions `scrape.yml` | e.g. every 6h | source_url / content_hash |
| Expire jobs (deadline passed) | Cloudflare Cron Trigger or GH Action calling signed internal route | daily 18:35 UTC (00:05 Asia/Colombo) | job_id + date |
| Expire featured promotions | same | hourly | promotion_id |
| Job alert digests | same (after email provider approved) | daily/weekly | (subscription, job) unique |
| Analytics daily rollup | same | daily | date |
| Stale/no-deadline review flags | same | daily | job_id |

## Publish/update/expire side effects (event-driven, in one service function)
1. Set status + timestamps in a DB transaction; write `audit_log`.
2. `revalidateTag('job:{id}')`, `'jobs:list'`, `'category:{slug}'`, `'sitemap'`.
3. (Optional, approved) enqueue Indexing API `URL_UPDATED`/`URL_DELETED` notification.
4. (Later) enqueue job-alert matching.
Use an `outbox` table so side effects retry independently and are not lost.

## Step-by-step for a new collector
1. Record source review (terms/robots/permitted method) in `job_sources.policy_notes`; only
   then set `is_active`.
2. Implement `scraper/collectors/{source}.py` with timeouts (10–20 s), bounded retries with
   exponential backoff + jitter (max 3), per-domain rate limit, max content size, identifying UA.
3. Normalise → `content_hash` → skip exact duplicates locally.
4. Gemini call only when needed; schema-constrained output; validate with Pydantic; on
   failure log and submit as `PENDING` with warnings or skip — never publish (FR-AI-08).
5. Submit via signed request with `Idempotency-Key`.
6. Record `scrape_runs` (start/end, found/created/skipped/failed, status, safe errors).
7. Fixture-based tests (no live sites — SRS §13.1).

## GitHub Actions rules (SEC-16)
- `permissions: contents: read` minimum; secrets via `secrets.*`; pin actions by SHA;
  `concurrency` group to prevent overlapping runs; `workflow_dispatch` for manual runs;
  `timeout-minutes`; on failure → notify owner (GitHub notification / email / issue creation).
- Global kill switch: `SCRAPER_ENABLED` repository variable + per-source `is_active`.

## Common mistakes
- Non-idempotent ingestion creating duplicates on retry.
- Cron in local time; forgetting Asia/Colombo for deadline comparisons.
- Logging full API keys or full page HTML with personal data.
- Following URLs the model returns.

## Testing requirements
- pytest: collectors with saved HTML/RSS fixtures; retry/backoff with mocked failures;
  Gemini mock (valid, malformed, injection) contracts.
- Integration: ingestion idempotency (same key twice → one job); invalid signature rejected.
- Expiry: deadline yesterday → EXPIRED, removed from listings & sitemap; promotion end passed
  → featured flag off.
- Outbox: failed side effect retried, not duplicated.

## Official documentation
- https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule
- https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://ai.google.dev/gemini-api/docs/structured-output
- https://ai.google.dev/gemini-api/docs/rate-limits
- https://docs.pydantic.dev/latest/
