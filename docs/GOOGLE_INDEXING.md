# Google Search Console & Indexing Guide — JobCity.com.lk

- **Status:** Ready for production domain go-live
- **Last updated:** 06 December 2026
- **Canonical domain:** `https://jobcity.com.lk`

> **Important:** Google Search Console does not guarantee indexing or rankings. Follow technical quality, originality, and structured data rules consistently.

## 1. Domain Ownership Verification (Recommended: DNS TXT)
1. Open [Google Search Console](https://search.google.com/search-console) and add a **Domain property** for `jobcity.com.lk`.
2. Copy the Google-provided `google-site-verification=...` TXT record.
3. Add the TXT record in **Cloudflare DNS** for `jobcity.com.lk` (TTL: Auto). Never commit this token to Git.
4. Click **Verify** in Search Console.
5. *(Optional fallback)* If HTML meta verification is needed, set `GOOGLE_SITE_VERIFICATION` in Cloudflare Workers environment variables — Next.js renders `<meta name="google-site-verification">` automatically when set.

## 2. Sitemap Submission
1. In Search Console → **Sitemaps**, submit only the sitemap index URL:
   `https://jobcity.com.lk/sitemap.xml`
2. Verify that child sitemaps (`/sitemaps/static.xml`, `/sitemaps/categories.xml`, `/sitemaps/districts.xml`, `/sitemaps/companies.xml`, `/sitemaps/jobs-1.xml`) are discovered with status **Success**.
3. Do not re-submit manually on every job publish — sitemaps refresh dynamically and are invalidated via cache tags.

## 3. Rich Results Validation Procedure (Pre-Launch & After Schema Changes)
1. Pick 3 published job URLs (one with salary & deadline, one with null salary, one remote) and 1 expired job URL.
2. Run each URL through [Google Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/).
3. Confirm:
   - Active eligible jobs show valid `JobPosting` with **0 errors**.
   - Visible page text matches every JSON-LD property (title, employer, location, deadline, salary).
   - Expired job URL emits **no** `JobPosting` JSON-LD.

## 4. Weekly Indexing Health Runbook
- **Pages report:** Review *Crawled – currently not indexed*, *Duplicate without user-selected canonical*, and *Soft 404*.
- **Enhancements → Job postings:** Resolve any invalid `jobLocation`, `validThrough`, or `hiringOrganization` warnings immediately.
- **Performance:** Filter by Country = **Sri Lanka** to track impressions/clicks across category hubs and job detail pages.
- **Core Web Vitals:** Confirm mobile LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1.

## 5. Google Indexing API Policy (Optional, Post-Launch Only — Decision D16)
- Google officially supports the Indexing API **only** for pages with `JobPosting` (or livestream `BroadcastEvent`) structured data.
- Default quota: ~200 publish requests/day per Google Cloud project.
- **Rules if enabled after launch:**
  - Send `URL_UPDATED` only on genuine new job publication or material edit; send `URL_DELETED` on expiry.
  - **Never** submit category, company, homepage, or career-advice URLs to the Indexing API.
  - Store service account credentials in Cloudflare Workers Secrets only; never commit JSON keys.
