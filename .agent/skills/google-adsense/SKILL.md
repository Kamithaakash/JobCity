---
name: google-adsense
description: >-
  Google AdSense integration, ad placement and policy compliance for JobCity.com.lk. Use this
  skill when building ad components (AdSenseProvider, DisplayAd, InArticleAd, SidebarAd,
  FooterAd, AdPlaceholder), choosing ad locations, wiring consent for ads, configuring
  ads.txt, preparing for AdSense review, or building the admin ad-placement screens.
---

# Google AdSense (JobCity.com.lk)

AdSense approval and revenue are NEVER guaranteed. Do not claim policy compliance without
review and testing.

## Activation criteria
- Any ad-related component, route, env var, or layout near an ad.
- AdSense readiness review (see `docs/ADSENSE_READINESS_CHECKLIST.md`).

## Configuration (env, never hardcoded)
```
NEXT_PUBLIC_ADSENSE_ENABLED=false
NEXT_PUBLIC_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT_HOME_MID=0000000000
NEXT_PUBLIC_ADSENSE_SLOT_LIST_SIDEBAR=0000000000
NEXT_PUBLIC_ADSENSE_SLOT_LIST_INLINE=0000000000
NEXT_PUBLIC_ADSENSE_SLOT_JOB_BOTTOM=0000000000
NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE_INCONTENT=0000000000
```
Client/slot IDs are public by nature but must still be env-configured. Admin placement
toggles (DB) can disable a slot without redeploy; they can never enable ads when the env
flag is false.

## Component design
- `AdSenseProvider`: loads `adsbygoogle.js` once with `next/script` (`afterInteractive`) only
  when `ENABLED && NODE_ENV==='production' && consentResolved`. Exposes context.
- `AdSlot` base → `DisplayAd`, `InArticleAd`, `SidebarAd`, `FooterAd`.
- `AdPlaceholder`: dev/preview grey box with slot name; same reserved dimensions.
- Every ad container: fixed `min-height` per breakpoint (prevents CLS), visible label
  "Advertisement", distinct background/border from job cards, `aria-label="Advertisement"`.

## Placement rules (JobCity.com.lk)
| Page | Allowed | Forbidden |
|---|---|---|
| Home | 1 unit between "Latest jobs" and "Categories" sections | Above the search box |
| Job listing | 1 inline unit after ~6th card; optional desktop sidebar | Styled like a job card |
| Job detail | 1 unit **below** related jobs / after main content | Within 150px of or adjacent to "Apply on employer site" button |
| Career article | Max ~1 per 3–4 paragraphs, spaced | Before the first paragraph |
| Admin, auth, error, legal, employer checkout | None | — |

## Policy checklist (verify against current official policy before launch)
- No "click the ads"/"support us" encouragement, no arrows pointing to ads.
- Ads never mimic navigation, buttons, job cards or apply CTAs.
- No ads on pages without meaningful publisher content (empty search results, 404).
- No ads in pop-ups, sticky overlays covering content, or near accidental-tap zones on mobile.
- No self-clicking; exclude admins from seeing live ads in production QA when practical.
- `ads.txt` at `/ads.txt` with the publisher ID (`app/ads.txt/route.ts`, env-driven).
- Consent: EEA/UK/CH visitors require a **Google-certified CMP (IAB TCF)**; implement Google
  Consent Mode v2 defaults (`ad_storage`, `ad_user_data`, `ad_personalization`,
  `analytics_storage` = denied until choice). Sri Lankan visitors: follow PDPA (No. 9 of 2022)
  disclosures; non-personalised ads option. See `security-and-privacy`.

## Steps
1. Confirm readiness pages and content value exist (see checklist doc).
2. Build components with placeholders; verify no network call to `googlesyndication` in dev.
3. Add consent integration, then `ads.txt`, then enable in production only after owner
   approves and AdSense account approves the site.

## Common mistakes
- Loading the AdSense script in dev/preview or before consent.
- Ads without reserved space (CLS).
- Too many ads on thin pages; placing ads next to the apply button.
- Hardcoding a real `ca-pub` ID in source.

## Testing requirements
- Unit: `AdSlot` renders placeholder when disabled/dev; renders `<ins class="adsbygoogle">`
  with env slot only when enabled+production+consent.
- E2E (Playwright): no request to `pagead2.googlesyndication.com` in dev; reserved height
  stable (CLS check); on job detail, bounding-box distance between ad container and apply
  button ≥ threshold at mobile/tablet/desktop viewports.
- Consent test: denied state → no personalised ad request / script not loaded per config.

## Official documentation
- https://support.google.com/adsense/answer/48182 (Programme policies)
- https://support.google.com/adsense/answer/1346295 (Ad placement policies)
- https://support.google.com/adsense/answer/9724 (Publisher policies / content)
- https://support.google.com/adsense/answer/12171612 (ads.txt)
- https://support.google.com/adsense/answer/13554116 (certified CMP requirement)
- https://developers.google.com/tag-platform/security/guides/consent
