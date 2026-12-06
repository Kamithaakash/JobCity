---
name: testing-and-documentation
description: >-
  Testing strategy and documentation standards for JobCity.com.lk. Use this skill when adding
  or running tests (Vitest, Playwright, pytest), SEO/structured-data validation, CI
  pipelines, requirement-to-test traceability, or creating/updating anything in docs/.
  Activate for SRS §13 and the Definition of Done.
---

# Testing & Documentation (JobCity.com.lk)

## Activation criteria
- Every feature change (tests + docs are part of done).
- Release candidate preparation.

## Tooling
| Layer | Tool | Location |
|---|---|---|
| TS unit/integration | Vitest | `apps/web/src/**/*.test.ts` |
| DB integration | Vitest + Neon branch or local Postgres (Docker) | `apps/web/tests/integration` |
| E2E / a11y / SEO HTML | Playwright + @axe-core/playwright | `apps/web/tests/e2e` |
| Python | pytest (+ respx/responses for HTTP mocks) | `scraper/tests` |
| Performance | Lighthouse CI | `.github/workflows/ci.yml` |
| Secrets | gitleaks | CI |

## Step-by-step
1. Map each test to SRS IDs or master-prompt sections in its name/describe block,
   e.g. `describe('FR-SEO-03 JobPosting JSON-LD', ...)`.
2. Maintain `docs/TRACEABILITY.md` (requirement → implementation file → test).
3. SEO suite (`tests/e2e/seo.spec.ts`): unique titles/descriptions across seeded jobs,
   canonical absolute & self-referencing, robots meta per route class, `/robots.txt`,
   sitemap XML validity (parse + schema), status codes (200/308/404/410).
4. Structured data suite: parse every `application/ld+json`, validate against a JSON
   schema derived from Google's required/recommended properties, assert consistency with
   visible content, assert absence on category/expired pages.
5. Ads suite: no ad network requests in dev, reserved heights, distance from apply button.
6. Promotion suite: date window logic, payment status transitions, expiry, admin-only access.
7. Automation suite: expiry, sitemap revalidation hook called, alert dedupe, retry, duplicate prevention.
8. Run all suites; record failures in the PR/summary — never hide or skip failing tests silently.

## Documentation standards
- Docs live in `docs/`; one topic per file; start with purpose, status, last-updated date.
- No real credentials, IDs, or tokens — use placeholders (`ca-pub-XXXXXXXXXXXXXXXX`).
- Every env var documented in `.env.example` and `docs/DEPLOYMENT_CHECKLIST.md` with where it is configured.
- Record decisions in `docs/DECISIONS.md` (ADR-lite: context, decision, owner approval date).
- Distinguish "implemented & tested", "implemented, untested", "planned".

## Common mistakes
- Tests depending on live third-party sites or real Gemini/Google APIs.
- Claiming "Rich Results valid" without running the official tool.
- Docs drifting from code (update in the same change).

## Testing requirements (for this skill itself)
- CI must run lint, typecheck, Vitest, pytest, Playwright (against preview build) and fail on errors.

## Official documentation
- https://vitest.dev/guide/
- https://playwright.dev/docs/intro , https://playwright.dev/docs/accessibility-testing
- https://docs.pytest.org/
- https://github.com/GoogleChrome/lighthouse-ci
- https://search.google.com/test/rich-results
- https://github.com/gitleaks/gitleaks
