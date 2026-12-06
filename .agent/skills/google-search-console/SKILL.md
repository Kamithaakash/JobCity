---
name: google-search-console
description: >-
  Google Search Console setup and operations for JobCity.com.lk. Use this skill when
  preparing site ownership verification, submitting sitemaps, writing indexing-monitoring
  or URL-inspection runbooks, building the admin "Sitemap & Indexing" screen, or
  considering the Search Console API or the Indexing API. Activate for FR-SEO-06.
---

# Google Search Console (JobCity.com.lk)

## Activation criteria
- Launch preparation / domain go-live.
- Admin SEO dashboard or indexing-status work.
- Any proposal to "push URLs to Google".

## Step-by-step
1. **Property type**: prefer a **Domain property** (`jobcity.com.lk`) verified via DNS TXT record
   at the DNS provider (Cloudflare DNS). This covers http/https/www/apex.
   Optionally add a URL-prefix property for the canonical origin.
2. **Verification secrets**: the TXT token is configured in DNS by the owner, never committed.
   If HTML-tag verification is chosen, read it from `GOOGLE_SITE_VERIFICATION` env var and render
   via Next.js `metadata.verification.google`. Document in `docs/GOOGLE_INDEXING.md`.
3. **Sitemap submission**: submit only `https://jobcity.com.lk/sitemap.xml` (the index). Also list it
   in robots.txt. Re-submission is not needed on every change.
4. **Monitoring runbook (weekly)**:
   - Pages report → "Why pages aren't indexed" — triage *Crawled – currently not indexed*,
     *Duplicate without user-selected canonical*, *Soft 404*.
   - Enhancements → **Job postings** report — fix errors (missing `validThrough`, invalid
     `jobLocation`, etc.).
   - Performance → queries/pages for category hubs and job pages; filter by country = Sri Lanka.
   - Core Web Vitals report.
5. **URL inspection workflow**: inspect a sample of new job URLs after publication; use
   "Test live URL" to confirm rendered JSON-LD; "Request indexing" only manually and sparingly.
6. **APIs (optional, later)**:
   - **Search Console API** (read-only reporting: search analytics, sitemaps list, URL Inspection
     API with daily quotas) — may feed the admin SEO dashboard via a service account with
     restricted access. Store credentials as secrets.
   - **Indexing API**: officially supported **only for pages with `JobPosting`** (and livestream
     `BroadcastEvent`). JobCity.com.lk *may* use it for genuinely new/updated/expired job pages
     (`URL_UPDATED` / `URL_DELETED`). Default quota is about 200 publish requests/day/project.
     Never use it for articles, categories or companies. Requires owner approval and a
     service account added as Owner in Search Console. It does not guarantee indexing.
7. Record all configuration (not secrets) in `docs/GOOGLE_INDEXING.md`.

## Best practices
- Check the Job postings enhancement report after each structural change.
- Track an "indexing health" metric in the admin: submitted vs. indexed (from Search Console
  export/API), labelled as *reported by Google* with date.
- Keep sitemaps clean so the "submitted and indexed" ratio is meaningful.

## Common mistakes
- Promising guaranteed or fast indexing — never do this.
- Bulk-submitting every URL via the Indexing API or abusing quotas with multiple projects
  (spam policy violation risk).
- Committing verification tokens or service-account JSON.
- Verifying only `http://` or a non-canonical host.

## Testing requirements
- Unit: verification meta renders only when env var set; absent otherwise.
- If Indexing API client is built: mock tests for quota handling, idempotency
  (one notification per material change), retries with backoff, `URL_DELETED` on expiry.
- Manual: documented checklist in `docs/SEO_TESTING.md` (URL Inspection of 3 sample pages).

## Official documentation
- https://support.google.com/webmasters/answer/9008080 (verification)
- https://support.google.com/webmasters/answer/7451001 (sitemaps report)
- https://support.google.com/webmasters/answer/9012289 (URL inspection)
- https://developers.google.com/webmaster-tools (Search Console API)
- https://developers.google.com/search/apis/indexing-api/v3/quickstart
- https://developers.google.com/search/apis/indexing-api/v3/quota-pricing
