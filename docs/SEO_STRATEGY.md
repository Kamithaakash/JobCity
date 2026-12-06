# Technical SEO Strategy — JobCity.com.lk

- **Status:** Implemented (Backend/Metadata/Sitemaps/JSON-LD core); UI routes pending Figma approval
- **Last updated:** 06 December 2026
- **Canonical origin:** `https://jobcity.com.lk` (apex; `www.jobcity.com.lk` → 308 redirect to apex)

## 1. URL Architecture & Indexability Matrix

| Route | Indexable? | Canonical | Structured Data |
|---|---|---|---|
| `/` | Yes (`index,follow`) | `https://jobcity.com.lk` | `Organization`, `WebSite` |
| `/jobs`, `/government-jobs`, `/private-jobs`, `/it-jobs`, `/internships` | Yes | Self | `BreadcrumbList` |
| `/jobs/{slug}-{shortId}` (Active `PUBLISHED`) | Yes | Self (308 if slug text stale) | `JobPosting`, `BreadcrumbList` |
| `/jobs/{slug}-{shortId}` (`EXPIRED` ≤ 30d) | Yes (Closed banner) | Self | **None** (`JobPosting` removed immediately) |
| `/jobs/{slug}-{shortId}` (`EXPIRED` 31–180d) | `noindex,follow` | Self | **None** |
| `/jobs/{slug}-{shortId}` (`EXPIRED` > 180d) | HTTP `410 Gone` | — | — |
| `/districts/{district}` | Yes if ≥ 1 active job; else `noindex` | Self | `BreadcrumbList` |
| `/companies/{slug}` | Yes if profile has real content | Self | `Organization` |
| `/career-advice`, `/career-advice/{slug}` | Yes when published | Self | `Article`, `BreadcrumbList` |
| `/jobs?q=...`, multi-filter combinations | `noindex,follow` | Hub URL | None |
| `/admin/**`, `/api/**`, `/auth/**` | Disallowed in `robots.txt` + auth-protected | — | None |

## 2. Dynamic Metadata Rules (`apps/web/src/lib/seo/metadata.ts`)
- Every indexable page generates a unique `<title>` (≤ 60 chars) and `<meta name="description">` (120–160 chars) from validated DB fields.
- Homepage title: `Latest Job Vacancies in Sri Lanka | JobCity.com.lk`
- Job detail title: `{Title} Job Vacancy in {Location|Sri Lanka} | JobCity.com.lk`
- Open Graph (`en_LK`, `siteName: JobCity.com.lk`) and Twitter Card metadata included on all public routes.

## 3. Robots.txt & XML Sitemaps
- **`/robots.txt`** (`apps/web/src/app/robots.ts`): allows public crawling, disallows `/admin`, `/api/`, `/auth`, `/employer/dashboard`, and sort/UTM query params; advertises `https://jobcity.com.lk/sitemap.xml`.
- **`/sitemap.xml`** (`apps/web/src/app/sitemap.xml/route.ts`): XML Sitemap Index referencing `/sitemaps/static.xml`, `/sitemaps/categories.xml`, `/sitemaps/districts.xml`, `/sitemaps/companies.xml`, and sharded `/sitemaps/jobs-{n}.xml` (max 10,000 active `PUBLISHED` jobs per shard).
- **Freshness:** Edge cached (`s-maxage=900`) and invalidated via `revalidateTag('sitemap')` on publish, update, or expiry.

## 4. Schema.org `JobPosting` (`apps/web/src/lib/seo/job-posting-jsonld.ts`)
- Emitted **only** on eligible active individual job pages (never on category/search/expired pages).
- Eligibility gate: `status === 'PUBLISHED'`, not past deadline (Asia/Colombo), non-empty title/description, known employer name, and known location or explicit `isRemote`.
- Never fabricates salary, deadline, or street address. Escapes `<` as `\u003c` to prevent XSS.
