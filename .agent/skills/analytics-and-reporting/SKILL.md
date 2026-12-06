---
name: analytics-and-reporting
description: >-
  Privacy-conscious Google Analytics 4 and business reporting for JobCity.com.lk. Use this
  skill when adding GA4, defining or firing analytics events, building the admin
  analytics dashboard, first-party click counters, or writing
  docs/ANALYTICS_IMPLEMENTATION.md. Activate for FR-SEO-06.
---

# Analytics and Reporting (JobCity.com.lk)

## Activation criteria
- Any `gtag`/GA4 code, event emission, admin metrics, or reporting jobs.

## Event catalogue (no PII in any parameter)
| Event | Params |
|---|---|
| `page_view` | automatic (enhanced measurement) |
| `view_job` | `job_id` (public short id), `category`, `district`, `job_type`, `is_featured` |
| `search_jobs` | `search_term` (truncated 100 chars; strip emails/phones via regex), `results_count` |
| `filter_jobs` | `filter_type`, `filter_value` |
| `click_apply` | `job_id`, `apply_method` (url/email), `category` |
| `share_job` | `job_id`, `method` (whatsapp/facebook/linkedin/copy/native) |
| `subscribe_job_alert` | `alert_type` (category/district/keyword) — no email |
| `employer_contact` | `form_type` |
| `view_featured_job` | `job_id`, `placement` |

## Step-by-step
1. `lib/analytics/track.ts` typed wrapper: `track(event: EventName, params: EventParams[E])`
   — compile-time event schema; no-op when `NEXT_PUBLIC_GA_MEASUREMENT_ID` unset or in dev.
2. Load GA4 via `next/script` after consent defaults are set (Consent Mode v2:
   `analytics_storage` denied by default where required; see `security-and-privacy`).
3. Enable IP-related privacy settings available in GA4 (data retention 2–14 months as owner
   decides; disable Google signals unless approved).
4. **First-party counters** (measured, not modelled): `job_metrics_daily(job_id, date,
   views, apply_clicks, shares)` incremented via a lightweight rate-limited endpoint or
   batched queue — powers featured-job performance reports for employers independent of GA
   consent. No cookies/PII; bot filtering by UA heuristics.
5. **Admin dashboard**: show source per metric — "Measured (first-party DB)",
   "Reported by GA4 (sampled/modelled, consented users only)", "Reported by Search Console",
   "Reported by AdSense". Never mix them silently.
6. GA4 Data API (optional, later) via service account secret, cached daily into DB.

## Common mistakes
- Sending email, phone, names or full free-text queries containing PII to GA4.
- Firing GA before consent where consent is required.
- Presenting GA numbers as exact counts.
- Double-counting `page_view` with manual + automatic tracking in App Router navigations.

## Testing requirements
- Unit: `track` no-op in dev; PII scrubber strips emails/phones; param types enforced.
- E2E: with consent denied, no `collect` requests to GA (or only cookieless pings if
  Consent Mode advanced is chosen — document the choice).
- Integration: first-party counter increments, rate limit, idempotency per request id.

## Official documentation
- https://developers.google.com/analytics/devguides/collection/ga4
- https://developers.google.com/analytics/devguides/collection/ga4/events
- https://support.google.com/analytics/answer/6366371 (PII policy)
- https://developers.google.com/tag-platform/security/guides/consent
- https://developers.google.com/analytics/devguides/reporting/data/v1
