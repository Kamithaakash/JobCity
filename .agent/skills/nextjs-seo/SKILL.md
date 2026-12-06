---
name: nextjs-seo
description: >-
  Next.js App Router SEO implementation patterns for JobCity.com.lk on Cloudflare (OpenNext).
  Use this skill when writing generateMetadata, metadata routes (robots.ts, sitemap.ts,
  opengraph-image), dynamic route segments, server rendering/caching decisions,
  revalidation, or SEO-relevant performance work in apps/web.
---

# Next.js SEO (JobCity.com.lk)

Stack: Next.js (App Router, TypeScript strict) deployed to Cloudflare Workers via
`@opennextjs/cloudflare` (validate current compatibility before use — SRS §8.1).

## Activation criteria
- Any file under `apps/web/src/app/**` that is publicly routable.
- Caching/revalidation changes for job, category, sitemap routes.

## Step-by-step
1. **Root layout** `app/layout.tsx`: `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL)`,
   default title template `'%s | JobCity.com.lk'`, default OG image, `lang="en"` (switch per locale later).
2. **Central helper** `lib/seo/metadata.ts` → `buildMetadata({ title, description, path,
   noindex?, ogImage? })` returning `Metadata` with `alternates.canonical`, `openGraph`
   (`type`, `url`, `siteName: 'JobCity.com.lk'`, `locale: 'en_LK'`), `twitter` card, `robots`.
   All pages call this helper — no ad-hoc metadata.
3. **Dynamic pages**: `generateMetadata({ params })` fetches via the same cached data
   function as the page (`React.cache` / `unstable_cache` with tags) to avoid double queries.
   Next.js 15+: `params` is a Promise — `await params`.
4. **Not found / redirect**: call `notFound()` for unknown ids; `permanentRedirect()` for
   non-canonical slugs; expired-job behaviour from `google-job-posting-schema`.
5. **Metadata routes**: `app/robots.ts`, `app/sitemap.xml/route.ts` (index) and
   `app/sitemaps/[name]/route.ts` (children) returning `application/xml`; or
   `generateSitemaps` if it supports the needed index layout on the chosen Next version.
6. **OG images**: `opengraph-image.tsx` per job using `next/og` `ImageResponse` (title,
   company, location, deadline, brand). Confirm it runs on Workers; fallback static image.
7. **Rendering**: job/category pages server-rendered with ISR-style caching
   (`revalidate` + `revalidateTag('job:{id}')`, `'jobs:list'`, `'sitemap'`) triggered by admin
   publish/expire actions. Cloudflare needs an incremental cache binding (R2/KV) for OpenNext
   — document it.
8. **Client components** only for interactive bits (filters UI, share menu, consent banner).
9. **Fonts/images**: `next/font` self-hosted; images via `next/image` with a Cloudflare-
   compatible loader (or `unoptimized` + pre-sized assets) — verify on Workers.

## Best practices
- Searchable params (`?q=`, filters) read via `searchParams` on the server; page sets
  `robots: { index: false, follow: true }` when filters/q present.
- Breadcrumb component emits both visible nav and `BreadcrumbList` JSON-LD.
- Keep the `<head>` deterministic; avoid client-side title changes.

## Common mistakes
- `'use client'` at page level → content not in initial HTML.
- Forgetting `metadataBase` → relative OG URLs.
- Duplicating DB queries in `generateMetadata` and page without caching.
- Using Node-only APIs (fs, crypto Node module specifics) that fail on Workers.
- Reading `process.env` secrets in client components (only `NEXT_PUBLIC_*` are safe).

## Testing requirements
- Unit: `buildMetadata` (canonical absolute, noindex flag, OG fields).
- Integration: render route handlers for robots/sitemaps.
- E2E: fetch HTML with JS disabled; assert `<title>`, canonical, description, JSON-LD present.
- Build check: `opennextjs-cloudflare build` succeeds; preview with `wrangler dev`.

## Official documentation
- https://nextjs.org/docs/app/api-reference/functions/generate-metadata
- https://nextjs.org/docs/app/api-reference/file-conventions/metadata
- https://nextjs.org/docs/app/api-reference/functions/generate-sitemaps
- https://nextjs.org/docs/app/guides/caching
- https://opennext.js.org/cloudflare
- https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
