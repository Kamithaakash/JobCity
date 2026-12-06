---
name: web-performance
description: >-
  Core Web Vitals, mobile performance, caching and accessibility for JobCity.com.lk. Use this
  skill when building or reviewing UI components, layouts with ads, images/fonts,
  caching headers, database query performance, or running Lighthouse/axe checks.
  Activate for NFR-01, NFR-06, NFR-07.
---

# Web Performance & Accessibility (JobCity.com.lk)

Targets (p75, mobile, field data): **LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1**.
Many Sri Lankan users browse on mid-range Android over 4G — test with throttling.

## Activation criteria
- New page/component, third-party script, image, font, ad slot, DB query on a public route.

## Step-by-step
1. **LCP**: server-render the H1/job title and first job cards; no client fetch for primary
   content; preload only the LCP image if any (prefer text LCP); self-host fonts with
   `next/font` (`display: swap`, subset latin; add Sinhala/Tamil fonts only on pages needing them).
2. **CLS**: reserve space for ads (`min-height`), images (`width`/`height`), consent banner
   (overlay at bottom, not pushing content), web fonts (size-adjust via next/font).
3. **INP**: keep client JS small; filters use URL navigation/forms; defer third-party scripts
   (`afterInteractive`/`lazyOnload`); avoid heavy UI libraries.
4. **Caching**: public pages cached at edge with tag revalidation; static assets immutable;
   API list responses `s-maxage` short; admin `no-store`.
5. **Database**: indexes per SRS §7.2 (status, published_at, deadline, district, category,
   company) + GIN for full-text `tsvector`; bounded `LIMIT`; keyset pagination for large lists;
   `EXPLAIN ANALYZE` slow queries.
6. **Bundle**: `@next/bundle-analyzer` check; budget e.g. ≤ 170 KB gzipped JS on job detail.
7. **Accessibility (WCAG 2.2 AA)**: semantic landmarks, skip link, visible focus, labels on all
   inputs, contrast ≥ 4.5:1, target size ≥ 24px, keyboard-operable filters/menus/dialogs,
   `lang` attributes for Sinhala/Tamil content, status not conveyed by colour alone
   (Featured / Closed badges have text).

## Common mistakes
- Ads, consent banners or late-loading fonts shifting layout.
- Client-side rendering job lists "for interactivity".
- Unbounded `SELECT *` on jobs table.
- Icons-only buttons without accessible names.

## Testing requirements
- Lighthouse CI on `/`, `/jobs`, a job detail, an article (mobile preset) with budgets.
- Playwright + `@axe-core/playwright` on key pages — zero serious/critical violations.
- Keyboard-only E2E path: search → filter → open job → apply link.
- Field monitoring via Search Console CWV report / `web-vitals` (consented) after launch.

## Official documentation
- https://web.dev/articles/vitals
- https://web.dev/articles/optimize-lcp , /optimize-inp , /optimize-cls
- https://www.w3.org/TR/WCAG22/
- https://nextjs.org/docs/app/guides/fonts , https://nextjs.org/docs/app/guides/images
- https://developers.google.com/web/tools/lighthouse
