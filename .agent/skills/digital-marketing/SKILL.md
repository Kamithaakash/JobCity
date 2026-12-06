---
name: digital-marketing
description: >-
  Ethical digital marketing and website promotion for JobCity.com.lk in the Sri Lankan market.
  Use this skill when building social share features (Facebook, LinkedIn, WhatsApp),
  share templates, job alerts email flows, referral/UTM tracking, career content
  marketing, employer promotion pages, or writing docs/DIGITAL_MARKETING_PLAN.md.
---

# Digital Marketing (JobCity.com.lk)

## Activation criteria
- Share buttons, OG cards, job alert subscription, referral links, campaign UTMs,
  marketing copy, social automation proposals.

## Step-by-step
1. **Share links** (no third-party SDKs/trackers needed):
   - WhatsApp: `https://wa.me/?text={encoded}`
   - Facebook: `https://www.facebook.com/sharer/sharer.php?u={url}`
   - LinkedIn: `https://www.linkedin.com/sharing/share-offsite/?url={url}`
   - Native: `navigator.share()` on mobile with fallback "Copy link".
   Append `utm_source={network}&utm_medium=social_share&utm_campaign=job_share` to the shared
   URL; canonical tag strips them.
2. **Share template** (built from validated fields; omit missing ones, never invent):
   ```
   {title} – {company}
   📍 {location} | ⏳ Apply by {deadline}
   Details & apply: {url}
   via JobCity.com.lk
   ```
3. **OG card**: per-job image (see `nextjs-seo`) with title, company, location, deadline, brand.
4. **Job alerts**: double opt-in email, preference centre (categories, districts, keywords,
   frequency daily/weekly), one-click unsubscribe (RFC 8058 `List-Unsubscribe` +
   `List-Unsubscribe-Post`), per-user dedupe (`alert_deliveries(user, job)` unique), rate
   limits. Email provider requires owner approval (SRS §14.2). Marketing consent separate
   from alert consent.
5. **Official page automation** (optional, later): posting to the owner's Facebook Page /
   LinkedIn Page only via official APIs (Meta Graph API Pages, LinkedIn Community Management API)
   with owner tokens stored as secrets, curated digest (e.g. "Top 10 IT jobs this week"),
   not one post per job. Requires owner approval.
6. **Content marketing**: career-advice calendar (CV writing, interview prep, government
   recruitment process, IT career paths, internships); each piece reviewed for accuracy.
7. **Referral/growth**: employer referral codes, campaign tracking via UTM → GA4; no
   incentivised fake reviews, no paid links, no link schemes.

## Sri Lanka channel notes
- WhatsApp and Facebook are dominant for job sharing; LinkedIn for professional/IT roles.
- Consider WhatsApp Channel / Telegram channel as manual curated broadcasts (owner-run).
- Sinhala/Tamil share copy is a later-phase enhancement (SRS FR-PUB-10).

## Common mistakes
- Auto-posting every job (spam, platform rule violations).
- Sending alerts without verified opt-in or without unsubscribe.
- Using UTM URLs as canonical / in sitemaps.
- Fake urgency ("Only 2 hours left!") not supported by data.

## Testing requirements
- Unit: share text builder omits null fields; URL encoding; UTM appended.
- E2E: share menu keyboard accessible; Copy link works.
- Alerts: verification token single-use + expiry; unsubscribe token works without login;
  dedupe prevents double send; rate limit enforced.

## Official documentation
- https://developers.facebook.com/docs/sharing/webmasters (OG tags & sharing)
- https://www.linkedin.com/help/linkedin/answer/a521928 (share/OG)
- https://faq.whatsapp.com/5913398998672934 (click-to-chat)
- https://support.google.com/analytics/answer/10917952 (UTM/campaign URLs)
- https://support.google.com/a/answer/81126 (email sender guidelines)
- https://developers.google.com/search/docs/essentials/spam-policies#link-spam
