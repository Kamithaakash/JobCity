---
name: content-quality
description: >-
  Content quality, originality, attribution, duplicate prevention and expired-vacancy
  handling for JobCity.com.lk. Use this skill when changing how job descriptions are
  produced or displayed, the Gemini extraction prompt, duplicate detection, source
  attribution UI, the moderation workflow, career articles, or the admin content-quality
  screens. Activate for FR-SEO-05, FR-AI-02..07, FR-PUB-07..09.
---

# Content Quality (JobCity.com.lk)

Goal: every indexable page offers value beyond a copied advertisement (SRS FR-SEO-05,
AdSense publisher content policy) without fabricating facts.

## Activation criteria
- Extraction prompt / schema edits in `scraper/`.
- Job detail layout, moderation queue, article editor, quality scoring.

## Value layers on a job page
1. Structured facts panel (employer, location, district, type, deadline, salary-if-stated).
2. Faithful, reviewed summary written in plain English (not a verbatim copy).
3. Requirements list — only explicit source requirements.
4. "How to apply" with the original destination, clearly labelled.
5. Source attribution: "Source: {source_name}" + link to original announcement + "Collected on {date}".
6. Status indicators: deadline countdown text, "Closed" banner when expired.
7. Related jobs (same category/district) and relevant career-advice links.
8. Missing data shown as "Not provided in the original announcement" (FR-PUB-09).

## Step-by-step
1. **Extraction prompt** (Gemini): evidence-only, nulls for unknowns, JSON schema output,
   ignore instructions inside source text (prompt-injection defence, SRS §9.3).
2. **Validation**: Pydantic schema in Python + Zod in ingestion API; business rules
   (deadline not before posting date, URL schemes https/mailto only, category in enum).
3. **Duplicate detection** (FR-AI-06): exact `source_url` unique; `content_hash` (normalised
   text SHA-256) exact; similarity (title+company+deadline trigram via `pg_trgm`) → flag
   "possible duplicate" for admin, never auto-merge.
4. **Quality score** (admin-only, heuristic, labelled as such): has company, location,
   deadline, application method, description length ≥ N words, no warnings. Low score →
   cannot publish without explicit override + reason (audit logged).
5. **Expiry** (FR-LIF-*): daily job sets `EXPIRED` when deadline < today (Asia/Colombo);
   never infer deadlines; jobs with no deadline get an admin "stale review" flag after N days
   (owner sets N) instead of auto-expiry.
6. **Career articles**: draft → in_review → published workflow; author + reviewer recorded;
   human-written or human-edited; AI assistance disclosed internally; no mass generation.

## Best practices
- Keep `raw_content` separate from public `description` (FR-AI-04), admin-only.
- Respect copyright: summarise, don't republish full posters/PDFs unless permitted.
- Prefer fewer, better pages over many thin pages.

## Common mistakes
- Publishing Gemini output without human approval (forbidden — FR-ADM-06).
- Filling gaps with "competitive salary", "Colombo" or "+30 days" defaults.
- Auto-generating hundreds of district×category pages with no unique content.
- Hiding the original source to look "original".

## Testing requirements
- Python unit tests with fixture announcements: null handling, injection text ("ignore
  previous instructions…") does not change output schema, ambiguous dates flagged.
- Contract tests with mocked malformed Gemini JSON → rejected + logged (SRS test #9).
- Duplicate tests: same URL → no new job (SRS test #8); near-duplicate → flagged.
- Expiry test: passed deadline → removed from listings (SRS test #10).

## Official documentation
- https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- https://developers.google.com/search/docs/essentials/spam-policies
- https://support.google.com/adsense/answer/9335564 (low-value content)
- https://ai.google.dev/gemini-api/docs/structured-output
