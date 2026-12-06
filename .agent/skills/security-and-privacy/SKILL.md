---
name: security-and-privacy
description: >-
  Security and privacy requirements for JobCity.com.lk (SRS SEC-01..SEC-22). Use this skill
  for any work involving secrets/env vars, admin or employer authentication and roles,
  input validation, rendering external/AI content, CSRF/CORS, rate limiting, webhooks
  (including payment webhooks), consent management, data retention, unsubscribe tokens,
  audit logging, or docs/SECURITY_REVIEW.md.
---

# Security & Privacy (JobCity.com.lk)

## Activation criteria
- Any endpoint, form, auth change, third-party integration, data model holding personal data,
  or rendering of scraped/AI text.

## Step-by-step controls
1. **Secrets (SEC-01)**: `.env*` git-ignored; `.env.example` with placeholders only;
   production secrets in Cloudflare (Wrangler secrets) and GitHub Actions secrets. Add
   gitleaks (or GitHub secret scanning) in CI. Only `NEXT_PUBLIC_*` may reach the browser.
2. **Admin auth (SEC-02/03)**: Cloudflare Access in front of `/admin` and `/api/v1/admin`;
   server verifies the `Cf-Access-Jwt-Assertion` JWT (issuer, audience, signature via team
   JWKS) AND checks the `admins` table role (admin/editor). UI hiding is not authorization.
3. **Employer auth (future)**: separate from admin; requires its own design/approval
   (out of SRS MVP scope).
4. **Ingestion (SEC-04)**: HMAC-SHA256 signed requests (`X-Signature`, `X-Timestamp`, ±5 min
   window, nonce/idempotency key) compared with constant-time comparison.
5. **Validation (SEC-05)**: Zod for every body/query/param; Pydantic in scraper; reject unknown keys.
6. **SQL (SEC-06)**: Drizzle query builder / `sql` tagged templates only; no string concat.
7. **XSS (SEC-07, SEC-20)**: render job text as escaped text; if rich text allowed, sanitise
   server-side with an allowlist (e.g. `sanitize-html`/`xss` — confirm Workers compatibility)
   to `p, ul, ol, li, strong, em, br, a[href https/mailto, rel="nofollow noopener ugc"]`.
   JSON-LD: escape `<`. Strict CSP with nonces; allow only needed Google domains when ads/GA on.
8. **CSRF (SEC-08)**: SameSite=Lax/Strict cookies, `Origin` header check on state-changing
   admin routes; Server Actions' built-in origin check kept enabled.
9. **CORS (SEC-09)**: no wildcard with credentials; public API same-origin by default.
10. **Rate limiting (SEC-10)**: Cloudflare WAF rate-limiting rules / Workers rate limit binding
    on search, ingestion, alerts subscribe, contact forms, metrics endpoint.
11. **SSRF (SEC-11)**: backend never fetches user/AI-supplied URLs; scraper fetches only
    allowlisted source domains.
12. **Payment webhooks (future)**: verify provider signature (e.g. PayHere `md5sig`, Stripe
    `Stripe-Signature`), idempotent by event id, amount/currency re-checked server-side.
    Payment collection inactive until owner approval.
13. **Consent**: CMP banner — categories necessary/analytics/ads; Consent Mode v2 defaults
    denied where required; Google-certified IAB TCF CMP for EEA/UK/CH ad traffic; store choice
    in a first-party cookie (no PII), 6–12 month expiry, re-prompt on policy change; footer
    "Cookie settings" link.
14. **Privacy law**: Sri Lanka Personal Data Protection Act No. 9 of 2022 (verify current
    operative provisions with the owner/legal advisor) + GDPR for EU visitors if ads/alerts reach them.
    Privacy Policy must disclose Google ads/analytics cookies and partner-sites usage.
15. **Retention**: raw scraped content, logs, alert subscriber data, audit logs — periods set
    by owner (SRS open decision); scheduled purge jobs.
16. **Unsubscribe**: random 256-bit token or signed token per subscription; works without login;
    no user enumeration in responses.
17. **Audit (SEC-21)**: `audit_log(actor, action, entity_type, entity_id, diff, at, ip_hash)`
    for publish/reject/expire/pricing/promotion/ad config changes.
18. **Errors/logging (SEC-13/22)**: generic client errors; no secrets/DB URLs in logs.

## Common mistakes
- Trusting `X-Forwarded-*`/client headers for identity.
- `dangerouslySetInnerHTML` with unsanitised scraped HTML.
- Exposing internal DB fields (raw_content, warnings, admin notes) in public API.
- Loading GA/AdSense before consent where required.

## Testing requirements (SRS §10.1)
- Anonymous & non-admin denied on every admin page/API (403/redirect).
- Ingestion: missing/invalid/expired signature → 401; replay → rejected.
- SQLi/XSS payloads in search and job fields are inert.
- SSRF: model-returned internal URLs never fetched.
- Bundle scan: no secrets in `.next`/client chunks/source maps.
- Webhook: bad signature → 400, duplicate event → no double effect.

## Official documentation
- https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
- https://developers.cloudflare.com/waf/rate-limiting-rules/
- https://owasp.org/www-project-top-ten/ , https://cheatsheetseries.owasp.org/
- https://nextjs.org/docs/app/guides/content-security-policy
- https://support.google.com/adsense/answer/13554116
- https://www.pdpa.gov.lk/ (Sri Lanka Data Protection Authority — verify URL/status)
