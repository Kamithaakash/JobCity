---
name: google-job-posting-schema
description: >-
  Schema.org JobPosting JSON-LD for JobCity.com.lk job detail pages. Use this skill when
  generating, changing or testing structured data for vacancies, handling expired/filled
  jobs, or mapping database job fields to Google job-search properties. Activate for
  FR-SEO-03, FR-SEO-04, FR-PUB-09 and FR-LIF-04.
---

# Google JobPosting Structured Data (JobCity.com.lk)

## Activation criteria
- Editing the job detail page, the JSON-LD builder, job data model, or expiry logic.

## Eligibility gate (all must be true, else emit NO JobPosting)
1. `status = PUBLISHED` and not expired (`deadline` null or ≥ today in Asia/Colombo).
2. Page is a single, specific vacancy (never category, search, company or article pages).
3. `title` and a reviewed `description` exist.
4. `hiringOrganization` name is known (company not null). If unknown → no JSON-LD (Google
   requires it); the page still renders with "Employer not provided".
5. A location is known (`jobLocation`) OR the job is explicitly remote (`jobLocationType:
   TELECOMMUTE` + `applicantLocationRequirements` Country LK). Unknown → no JSON-LD.
6. No unresolved high-risk moderation flags.

## Property mapping
| Property | Source | Rule |
|---|---|---|
| `title` | `jobs.title` | Job title only; no company, salary, or "urgent" |
| `description` | `jobs.description` (sanitised HTML) | Must equal visible description |
| `datePosted` | `jobs.published_at` | ISO 8601 |
| `validThrough` | `jobs.deadline` | Omit if null — never infer (FR-LIF-04) |
| `employmentType` | `jobs.job_type` | Map enum → FULL_TIME, PART_TIME, CONTRACTOR, TEMPORARY, INTERN, VOLUNTEER, PER_DIEM, OTHER |
| `hiringOrganization` | `companies` | `name`, `sameAs` (official website only if verified), `logo` (if stored) |
| `jobLocation` | `location`/`district` | `Place` → `PostalAddress` with `addressLocality`, `addressRegion` (district/province), `addressCountry: "LK"`; never invent street address |
| `baseSalary` | `salary_min/max/currency/period` | Only if explicitly stated by source; `MonetaryAmount` + `QuantitativeValue` + `unitText` |
| `identifier` | company + public job id | `PropertyValue` |
| `directApply` | — | Default **false/omitted**: users apply on employer site via the source. Only `true` if JobCity.com.lk itself hosts a short apply flow (not in scope) |
| `url` | canonical URL | |

## Step-by-step
1. Build JSON-LD in a pure function `buildJobPostingJsonLd(job): JobPosting | null` under
   `apps/web/src/lib/seo/` with a Zod-validated input.
2. Render with `<script type="application/ld+json">` server-side, serialising with
   `JSON.stringify` and escaping `<` as `\u003c` to prevent script injection.
3. The visible page must show every value used in JSON-LD (title, employer, location,
   deadline, salary if present, employment type).
4. **Expiry handling** (Google guidance): when a job expires or is filled —
   remove the JSON-LD immediately (or keep `validThrough` in the past), show an
   "This vacancy has closed" banner, remove from listings and the jobs sitemap, and (if the
   Indexing API is enabled) send `URL_DELETED`/`URL_UPDATED`. After a grace period add `noindex`;
   after the retention period return `410` or keep as non-indexed archive (owner decision).
5. Add `BreadcrumbList` JSON-LD on job pages; `Organization` + `WebSite` on homepage.

## Common mistakes
- Fabricating salary, address, deadline, or employer to "pass validation".
- JSON-LD on listing pages or for expired jobs.
- `validThrough` set to a default (e.g. +30 days) when source gave none.
- Description in JSON-LD differing from the page, or containing raw unsanitised HTML.
- Marking `directApply: true` when the user is sent to a third-party site.
- Treating Gemini output as verified fact.

## Testing requirements
- Unit (Vitest): eligibility gate (each failing condition → `null`); mapping of every enum;
  null salary → no `baseSalary`; null deadline → no `validThrough`; expired → `null`;
  XSS payload in description escaped; output parses as JSON.
- Snapshot of a complete fixture job.
- Consistency test: render page HTML, parse JSON-LD, assert title/company/location/deadline
  appear in visible text.
- Manual: Rich Results Test + Schema Markup Validator procedure in `docs/SEO_TESTING.md`.

## Official documentation
- https://developers.google.com/search/docs/appearance/structured-data/job-posting
- https://developers.google.com/search/docs/appearance/structured-data/sd-policies
- https://search.google.com/test/rich-results
- https://validator.schema.org/
- https://schema.org/JobPosting
