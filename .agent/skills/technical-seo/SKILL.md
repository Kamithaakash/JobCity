---
name: technical-seo
description: >-
  Technical SEO rules for JobCity.com.lk. Use this skill when creating or changing any
  public route, page metadata, canonical URLs, robots.txt, XML sitemaps, redirects,
  noindex rules, pagination/filter URL handling, or the site-wide indexing strategy.
  Activate for SRS requirements FR-SEO-01, FR-SEO-02, FR-PUB-06 and NFR-12.
---

# Technical SEO (JobCity.com.lk)

Canonical production origin: `https://jobcity.com.lk` (confirm www vs. apex with the owner
before launch; store it in `NEXT_PUBLIC_SITE_URL`, never hardcode it in components).

## Activation criteria
- Adding/renaming a public route or slug format.
- Touching `generateMetadata`, `app/robots.ts`, `app/sitemap*.ts`, middleware redirects.
- Changing which jobs are visible (status, expiry) — this changes sitemap/indexing eligibility.

## Step-by-step
1. **Classify the route** using the indexability matrix below. Every new route must be added
   to `docs/SEO_STRATEGY.md` with its class.
2. **Metadata**: implement via the `nextjs-seo` skill. Title ≤ ~60 chars, description
   ~120–160 chars, built from validated DB fields only. Pattern for jobs:
   `{Title} Job Vacancy in {Location|Sri Lanka} | JobCity.com.lk`. If location is null, do not
   invent one — fall back to "Sri Lanka" only as a site-scope phrase, never as the job's location.
3. **Canonical URL**: absolute, lowercase, no tracking params, no filter params, no trailing
   slash inconsistency. One canonical per resource.
4. **Stable job URLs**: `/jobs/{slugified-title}-{location?}-{shortId}`. The `shortId` (from the
   UUID or a sequential public id) is the lookup key; the slug text is cosmetic. If the slug
   text differs from the current canonical slug → `308` redirect to canonical.
5. **Redirects**: keep a `slug_redirects` table (old_path → job_id) for renamed companies/
   categories. Use 301/308, never chains longer than 1 hop.
6. **robots.txt** (`app/robots.ts`): allow `/`; disallow `/admin`, `/api/`, `/auth`,
   `/employer/dashboard`, `/*?*sort=`, internal search combos. Reference the sitemap index.
   Robots.txt is NOT access control — admin is protected by Cloudflare Access + server checks.
7. **noindex**: use `<meta name="robots" content="noindex,follow">` for: search result pages
   with free-text `q`, multi-filter combinations, pagination beyond page 1 of filtered views
   (keep page 2+ of main category pages indexable with self-canonical), thin empty categories
   (0 active jobs), expired jobs after grace period (see `google-job-posting-schema`).
   Never combine `noindex` with a robots.txt `Disallow` on the same URL (Google can't see the noindex).
8. **Sitemaps**: sitemap index at `/sitemap.xml` → children `/sitemaps/static.xml`,
   `/sitemaps/categories.xml`, `/sitemaps/companies.xml`, `/sitemaps/articles.xml`,
   `/sitemaps/jobs-{n}.xml`. Max 50,000 URLs or 50 MB uncompressed per file; split jobs at
   10,000 for safety. Include only status=PUBLISHED, not expired, canonical URLs.
   `lastmod` = real `updated_at` of material content (not request time). Skip `priority`/`changefreq`
   (Google ignores them).
9. **Freshness**: sitemaps are generated on request from the DB with short edge caching
   (e.g. `s-maxage=900`) and tag-based revalidation on publish/update/expire events.
10. **Update docs**: `docs/SEO_STRATEGY.md`, `docs/GOOGLE_INDEXING.md`.

## Indexability matrix
| Route | Index? | Notes |
|---|---|---|
| `/`, `/jobs`, `/government-jobs`, `/private-jobs`, `/it-jobs`, `/internships`, `/foreign-jobs`* | Yes | Category hubs, self-canonical |
| `/jobs/{slug}-{id}` (active) | Yes | JobPosting JSON-LD |
| `/jobs/{slug}-{id}` (expired) | noindex after grace, or 410 after retention | No JSON-LD |
| `/districts/{district}` | Yes if ≥1 active job | else noindex |
| `/companies/{slug}` | Yes if real profile content | sponsored label if paid |
| `/career-advice`, `/career-advice/{slug}` | Yes when published | Article schema |
| `/about`, `/contact`, `/privacy-policy`, `/terms`, `/disclaimer`, `/employers/advertise` | Yes | |
| `/jobs?q=...`, multi-filter URLs | noindex,follow | canonical to hub |
| `/admin/**`, `/api/**`, `/auth/**`, dashboards | Disallow + auth | |
\* `/foreign-jobs` only if the owner approves that category.

## Best practices
- Server-render all indexable content (no client-only job lists).
- Internal links: breadcrumbs, related jobs, category/district links — all plain `<a href>`.
- One `<h1>` per page matching the page's primary topic.
- Return real `404` for unknown slugs and `410` for permanently removed jobs.

## Common mistakes
- Generating identical titles like "Job Vacancy | JobCity.com.lk" for every job.
- Putting request time in `lastmod`.
- Indexing every filter combination (crawl-budget waste, thin content).
- Canonicalising paginated pages to page 1.
- Listing redirected or noindexed URLs in sitemaps.

## Testing requirements
- Unit: slug builder (Unicode/Sinhala/Tamil titles, collisions), canonical builder.
- Integration: `GET /robots.txt` content; sitemap index + children are valid XML, contain only
  published/active jobs, ≤ limits; `lastmod` equals DB timestamps.
- E2E: wrong slug → 308 to canonical; unknown id → 404; expired → correct robots meta/status.
- Metadata uniqueness test across a seeded set of ≥ 50 jobs.

## Official documentation
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- https://developers.google.com/search/docs/crawling-indexing/robots/intro
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- https://developers.google.com/search/docs/crawling-indexing/block-indexing
- https://developers.google.com/search/docs/crawling-indexing/301-redirects
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide
