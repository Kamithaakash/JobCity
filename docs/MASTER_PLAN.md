# JobCity.com.lk — Master Plan (Phase 1: Audit & Planning)

| Field | Value |
|---|---|
| Status | **Approved (06 Dec 2026) — Phase 2 (Figma) & Phase 0 (Backend/DB/Scraper) in progress** |
| Prepared | 06 December 2026 |
| Inputs | `JobLanka_SRS_v1.0.pdf` (19 pages, read in full) + Master Development Prompt (SEO, Indexing, AdSense, Marketing) |
| Brand | **JobCity.com.lk** — domain `jobcity.com.lk` (replaces "JobLanka"; `jobs.com.lk` was unavailable — see §2) |
| Rule | No application code until the owner approves this plan |

Legend: ✅ done · 🟡 needs owner decision · ⬜ not started · ⚠️ conflict between SRS and Master Prompt

---

## 1. Existing implementation report

| Item | Finding |
|---|---|
| Repository contents | Only `JobLanka_SRS_v1.0.pdf`. No source code, no Git repository, no README, no `package.json`, no scraper, no schema, no workflows. |
| Completed features | **None.** The project is greenfield. |
| Existing SEO / analytics / sitemap / ads | **None.** |
| Existing architecture | Defined only on paper (SRS §8): Next.js + TS on Cloudflare Workers (OpenNext), Neon + Drizzle, Python scraper on GitHub Actions, Gemini extraction, Cloudflare Access for admin. |
| Created in this phase | `AGENTS.md`, `.agent/skills/` (13 skills: 12 required + `architecture-and-design-patterns`, verified), `docs/MASTER_PLAN.md`, `docs/DECISIONS.md`, `docs/SRS_CHANGELOG.md`. |

> **Important:** The Master Prompt describes "an extension of the existing project". Because no code exists, the
> SRS MVP (public site, admin, DB, scraper, ingestion) **must be built first**. SEO and monetisation are then built on
> top of it, not bolted on later. The roadmap in §8 reflects this.

---

## 2. Brand rename: JobLanka → JobCity.com.lk

The SRS uses "JobLanka" throughout, and the Master Prompt used "Jobs.com.lk". The owner confirmed on 06 Dec 2026
that `jobs.com.lk` is unavailable and the domain is **`jobcity.com.lk`**. SRS §16.1 lists "Final brand name, logo and
domain" as an **open decision**, so the rename is legitimate. Wherever the Master Prompt says "Jobs.com.lk", read
"JobCity.com.lk" (e.g. homepage title `Latest Job Vacancies in Sri Lanka | JobCity.com.lk`).

| Where | Action |
|---|---|
| SRS document | ✅ Decided: keep the PDF as the baseline; changes recorded in [`SRS_CHANGELOG.md`](SRS_CHANGELOG.md). |
| Display name in UI / metadata | `JobCity.com.lk` (title suffix `| JobCity.com.lk`) 🟡 or short "JobCity" in the logo — confirm |
| Canonical origin | `https://jobcity.com.lk` or `https://www.jobcity.com.lk` 🟡 |
| Code identifiers / package names | `jobcity-com-lk` / `jobcity` (no "joblanka") |
| Schema.org `Organization` / OG `siteName` | `JobCity.com.lk` |
| Email sender / contact | e.g. `hello@jobcity.com.lk`, `alerts@jobcity.com.lk` 🟡 |
| Legal pages | Legal owner name (person/company) 🟡 — required by AdSense and Privacy Policy |

---

## 3. Requirements gap analysis (SRS v1.0 vs Master Prompt)

### 3.1 Conflicts that need your decision ⚠️

| # | Topic | SRS v1.0 says | Master Prompt says | Recommendation |
|---|---|---|---|---|
| C1 | Employer accounts & paid postings | **Out of scope** for MVP (§2.4) and "only after business validation" (§17) | Hybrid model: featured jobs, subscriptions, sponsored profiles | ✅ **Owner decision (06 Dec 2026):** Stage 1 = free aggregated job listings funded by AdSense. Stage 2 (later) = companies pay to post jobs/ads, and companies pay to search registered candidates. Everything is managed from the admin panel. See §6.1. |
| C2 | Payment gateway | Not mentioned; paid services need owner approval (§14.4) | "Prepare", but don't activate | Design the data model + webhook verification interface; pick a gateway later (e.g. PayHere, a Sri Lankan gateway; Stripe has limited LK support — must verify). **No activation.** |
| C3 | Job alerts | Later release (§4.2); email provider only after approval (§14.2) | Phase 8 feature | Keep it as Phase 8, after the MVP. Requires choosing an email provider (free tier, e.g. Resend/Brevo — verify). |
| C4 | Foreign jobs | Not listed (private, government, internships) | Homepage description mentions "foreign job opportunities" | ✅ Decided: **not at launch**. Add later only from official or SLBFE-licensed sources. Homepage copy will not mention foreign jobs until then. |
| C5 | Employer & candidate authentication | Only admin auth (Cloudflare Access) | Secure employer account access | Stage 2 needs **two new account types** (companies, job seekers). This is a new architectural component (e.g. Auth.js/Better Auth on Neon) and needs approval before Stage 2. |
| C10 | Candidate registration & CV storage | **Forbidden in MVP** (SEC-19, §2.4). §17 allows a CV feature only with a separately approved privacy/security design | Not in the Master Prompt; **new owner requirement** | Stage 2 only. Before building: a separate privacy & security design (explicit consent, candidate controls who sees their CV, PDPA No. 9 of 2022, encrypted file storage, malware scanning, retention/deletion, access logs, paid-employer verification). |
| C6 | Career advice / blog | Mentioned only as a risk mitigation (§16) | Full editorial section with workflow | Add it as new scope (draft → review → publish). Human-written content only. |
| C7 | Disclaimer page, `/employers/advertise` | Not listed | Required | Add to scope (low risk). |
| C8 | Admin screens | 6 MVP admin screens | 10 extra SEO/ads/promotion admin screens | Build MVP admin first; add the extra screens in later phases. |
| C9 | Analytics vendor | "Privacy-conscious analytics" (unspecified) | GA4 | GA4 with Consent Mode v2 + first-party counters for employer reports. |

### 3.2 Requirements present in both (to be built)

FR-PUB-01…11, FR-ADM-01…08, FR-SRC-01…09, FR-AI-01…08, FR-LIF-01…05, FR-SEO-01…06, SEC-01…22, NFR-01…12 —
none are implemented yet. Each will be mapped to tests in `docs/TRACEABILITY.md`.

### 3.3 New data entities needed beyond SRS §7.1

| Entity | Purpose | Phase |
|---|---|---|
| `districts` (25 SL districts + provinces) | District pages, `addressRegion` in JSON-LD | 3 |
| `slug_redirects` | 301/308 when slugs change | 3 |
| `audit_log` | SEC-21 / FR-ADM-07 | 0 |
| `outbox_events` | Reliable side effects (revalidate, Indexing API, alerts) | 3 |
| `articles`, `article_categories` | Career advice | 8 |
| `ad_placements` | Admin on/off per slot (env still gates) | 6 |
| `pricing_plans`, `promotions`, `promotion_history`, `employer_subscriptions`, `payments` | Monetisation | 7 |
| `employers` / `employer_users` | Employer accounts (after C5 approval) | 7b |
| `alert_subscriptions`, `alert_deliveries` | Job alerts with dedupe | 8 |
| `job_metrics_daily` | First-party views/apply clicks | 6 |
| `consent` | Not stored server-side; first-party cookie only | 6 |

---

## 4. SEO implementation plan (summary)

Detailed rules: [`technical-seo`](../.agent/skills/technical-seo/SKILL.md), [`nextjs-seo`](../.agent/skills/nextjs-seo/SKILL.md),
[`google-job-posting-schema`](../.agent/skills/google-job-posting-schema/SKILL.md), [`google-search-console`](../.agent/skills/google-search-console/SKILL.md).

1. **URL structure:** `/`, `/jobs`, `/jobs/{title-location}-{shortId}`, `/government-jobs`, `/private-jobs`, `/it-jobs`,
   `/internships`, (`/foreign-jobs` 🟡), `/districts/{district}`, `/companies/{slug}`, `/career-advice/{slug}`, and the legal pages.
2. **Metadata:** one central `buildMetadata()` helper; unique title/description from validated fields; canonical; OG/Twitter; robots.
3. **robots.txt:** allow public pages; disallow `/admin`, `/api/`, `/auth`, dashboards; point to the sitemap index.
4. **Noindex rules:** free-text search results, multi-filter combinations, empty categories, expired jobs after the grace period.
5. **Sitemaps:** index → static, categories, districts, companies, articles, jobs-N (split at 10k). Only published, active,
   canonical URLs. Real `lastmod`. Refreshed by tag revalidation when a job is published, updated or expired.
6. **JobPosting JSON-LD:** only for eligible active jobs; no fabricated fields; removed on expiry.
7. **Search Console:** Domain property via DNS TXT; submit the sitemap index; weekly monitoring runbook.
8. **Indexing API (optional 🟡):** officially supported for JobPosting pages only (~200 publish requests/day by default).
   Use it only for genuinely new or expired job URLs, never for articles or categories.
9. **Indexing strategy:** homepage → category hubs → high-quality job pages → real company profiles → useful articles.
   **No guaranteed rankings or indexing.**

---

## 5. AdSense readiness checklist

Detailed rules: [`google-adsense`](../.agent/skills/google-adsense/SKILL.md), [`security-and-privacy`](../.agent/skills/security-and-privacy/SKILL.md).

| # | Item | Status |
|---|---|---|
| A1 | Custom domain live over HTTPS with the canonical host decided | ⬜ 🟡 |
| A2 | About Us (who runs the site, mission, how jobs are sourced and verified) | ⬜ needs owner info |
| A3 | Contact Us (form + email; physical address optional 🟡) | ⬜ |
| A4 | Privacy Policy (Google ads/analytics cookies, partner-sites disclosure, PDPA No. 9 of 2022, GDPR for EU visitors) | ⬜ legal review advised |
| A5 | Terms & Conditions | ⬜ |
| A6 | Disclaimer (jobs come from third parties; we never charge job seekers; fraud warning) | ⬜ |
| A7 | Original value: structured facts, reviewed summaries, source attribution, expiry status, related jobs | ⬜ |
| A8 | Career advice: a starting set of useful, human-reviewed articles (count 🟡, e.g. 10–15) | ⬜ |
| A9 | Clear navigation, search, filters, breadcrumbs, mobile UX | ⬜ |
| A10 | Enough published active jobs before applying (threshold 🟡) | ⬜ |
| A11 | Google-certified CMP (IAB TCF) for EEA/UK/CH visitors + Consent Mode v2 | ⬜ 🟡 which CMP |
| A12 | `ads.txt` served from the env publisher ID | ⬜ |
| A13 | Ad components: production-only, consent-aware, reserved space, labelled "Advertisement", away from Apply buttons | ⬜ |
| A14 | No ads on thin/empty/error/legal/admin pages | ⬜ |
| A15 | Owner submits the site in the AdSense account (the agent never does) | ⬜ owner |

---

## 6. Employer promotion & website promotion plan (summary)

Skills: [`digital-marketing`](../.agent/skills/digital-marketing/SKILL.md), [`analytics-and-reporting`](../.agent/skills/analytics-and-reporting/SKILL.md).

### 6.1 Business model stages (owner decision, 06 Dec 2026)

```mermaid
flowchart LR
  S1["Stage 1: Free job aggregation\nJobs from permitted internet sources\nRevenue: Google AdSense"] --> S2a["Stage 2a: Company ads and paid job posts\nAdmin-managed featured jobs and company ads"]
  S2a --> S2b["Stage 2b: Accounts\nCompanies and job seekers register"]
  S2b --> S2c["Stage 2c: Talent search\nCandidates upload CVs; paying companies search candidates"]
```

| Stage | What | Revenue | Notes |
|---|---|---|---|
| 1 (first) | Collect jobs from the internet into one place, free for everyone | AdSense | The SRS MVP + SEO. Needs strong original value for AdSense approval. |
| 2a | Companies pay to post jobs / featured placements / ads; the admin enters them | Company payments (manual at first) | Admin-managed; no employer login needed yet |
| 2b | Company and job-seeker registration | — | New auth component (C5); needs approval |
| 2c | Candidates upload CVs; companies pay to search and contact candidates | Company subscriptions | Highest-risk feature: separate privacy/security design (C10), online payments (C2) |

Everything is managed from the admin panel at every stage.

**Employer monetisation (Stage 2a, admin-managed first):**
- `/employers/advertise` page: reach, how listings work, featured benefits, sponsored profiles, packages, contact.
- Pricing comes from the `pricing_plans` table, edited in the admin. **No prices are hardcoded**; the page shows "Contact us" until prices are set 🟡.
- Featured jobs: start/end dates, payment status (`unpaid/pending/paid/refunded/waived`), admin approval, history, hourly auto-expiry,
  a visible **"Featured"** label, shown in a separate labelled "Featured jobs" block. **Organic ordering is never secretly changed.**
- Subscriptions: Free / Basic / Professional / Custom as data only. Limits are enforced once employer accounts exist (C5).

**Website promotion:**
- Share buttons (WhatsApp, Facebook, LinkedIn, Copy, native share) with UTM tags; per-job OG image.
- Curated weekly digests posted manually (or via official APIs later) on Facebook Page, LinkedIn Page and WhatsApp Channel. No per-job spam.
- Job alerts (Phase 8): double opt-in, preferences, one-click unsubscribe, dedupe, rate limits.
- Content calendar: CV writing, interviews, government recruitment process, IT careers, internships.
- Partnerships: university career units, IT communities (ethical outreach, no paid links).
- KPIs: organic clicks (Search Console), job views, apply clicks, alert subscribers, employer enquiries.

---

## 7. Figma design plan

**Tooling status:** ✅ The **Figma plugin** (`antigravity-plugins-partners/plugin/figma`) is installed and
authenticated (`Themiya Galagedara`, Starter plan). Note: `whoami` reports `seat: "View"` on the starter team, so
before starting full screen creation we will verify write access (`create_new_file` / `use_figma`) in drafts/team;
if the Figma plan restricts write APIs, we will report that immediately and fall back to a Figma-ready spec + tokens.
I will never claim a Figma file exists when it doesn't.

**Figma file structure (SRS §12.2):** Cover/Readme · Foundations (tokens) · Components · Public Website · Advertising ·
Admin Dashboard · Prototype · Handoff.

**Design system:** colour (trust blue primary, neutral greys, semantic success/warning/danger; a distinct "Featured" amber
and an "Advertisement" grey that never matches buttons), type scale (Inter or similar + Noto Sans Sinhala/Tamil),
4/8-pt spacing, radii, elevation, breakpoints 360 / 768 / 1024 / 1280.

**Components:** Header/nav, footer, search bar, filter panel (mobile drawer), job card (standard/featured/closed),
badges (type, Featured, Closed, Government), pagination, breadcrumbs, share menu, consent banner + preferences dialog,
ad container (all sizes + placeholder), pricing card, tables, forms, toasts, empty/error/loading states.

**Screens (desktop + mobile, tablet for key pages):**
- Public (16): Home, Category, Search results, Job detail (active/closed), Government, Private, IT, Internships,
  Career advice list + article, About, Contact, Privacy, Terms, Disclaimer, Employer advertise, Featured job advertising.
- SRS extras: District listing, 404/error/unavailable states.
- Advertising (5): Pricing, Featured promotion, Sponsored company profile, Ad placement examples, Ad-free/premium
  (**recommended: skip** — not justified for a free job-seeker audience 🟡).
- Admin (SRS 6 + 10): Overview, Pending review, Job editor, Sources, Scraper runs, Access denied, SEO dashboard,
  Sitemap/indexing status, JSON-LD validation, AdSense config, Ad placements, Analytics, Promotions, Subscriptions,
  Content quality, Expired jobs.
- Stage 2 (designed later, not in the first Figma pass): company/job-seeker sign-up and login, candidate profile + CV upload,
  company talent search, company dashboard, admin user and CV moderation.

**Prototype flows:** visitor search → job detail → apply; admin review → publish; admin featured promotion → expiry.

**Workflow (SRS §12.6):** IA & flows → low-fi wireframes → owner review → hi-fi + tokens → prototype → **owner approval** → implementation.

---

## 8. Updated implementation roadmap

Each phase ends with tests passing, docs updated and owner sign-off.

| Phase | Name | Key outputs | Depends on |
|---|---|---|---|
| **1** | Audit & planning | Skills ✅, this plan ✅, decisions (§9) 🟡 | — |
| **2** | Figma design | Design system + all MVP/SEO/ad/admin screens + prototype | Phase 1 decisions, Figma access |
| **0*** | **MVP foundation (from SRS)** | Git repo + monorepo (`apps/web`, `scraper`, `.github/workflows`, `docs`), Neon + Drizzle schema & migrations, public listing/detail/search/filters, admin (Cloudflare Access) review/publish/expire, ingestion API, one permitted collector, Gemini extraction, scheduled runs, audit log | Phase 2 approval |
| **3** | Technical SEO foundation | metadata helper, canonical, URL scheme + redirects, robots, sitemap index, district/category hubs, noindex rules | 0* |
| **4** | JobPosting structured data | JSON-LD builder + eligibility gate + tests, Rich Results procedure | 3 |
| **5** | Content quality | quality score, duplicate flags, attribution UI, expiry/stale handling, legal pages | 0* |
| **6** | Google integrations | Search Console verification, GA4 + Consent Mode v2 + CMP, AdSense components (disabled), ads.txt, first-party metrics | 3–5 |
| **7a** | Stage 2a: company ads & paid job posts (admin-managed) | pricing plans, featured promotions, company ads, sponsored profiles, `/employers/advertise` | 6 |
| **8** | Marketing | share features, OG images, job alerts, career-advice CMS + editorial workflow | 6, email provider approval |
| **9** | Security & performance | security review, pen-test checklist, Lighthouse/axe budgets, CWV | all |
| **10** | Production readiness → **Stage 1 launch** | deployment & maintenance guides, external verification checklists, AdSense application prep | 9 |
| **11** | Stage 2b: accounts | company + job-seeker registration/login, employer subscriptions (payments inactive until approved) | C5 approval |
| **12** | Stage 2c: CVs & talent search | privacy/security design first, CV upload, candidate visibility controls, paid company search, payment gateway + signed webhooks | C2, C10 approval |

\*Phase 0 is inserted because nothing is built yet. Its UI parts run **after** Figma approval (SRS §12.1). ✅ Owner
approved: backend/DB/scraper work with no UI may run in parallel with Phase 2.

**Documentation produced along the way:** `docs/SEO_STRATEGY.md`, `GOOGLE_INDEXING.md`, `ADSENSE_IMPLEMENTATION.md`,
`ADSENSE_READINESS_CHECKLIST.md`, `EMPLOYER_PROMOTION.md`, `DIGITAL_MARKETING_PLAN.md`, `ANALYTICS_IMPLEMENTATION.md`,
`SECURITY_REVIEW.md`, `SEO_TESTING.md`, `TRACEABILITY.md`, `DECISIONS.md`, `SRS_CHANGELOG.md`, deployment checklist,
maintenance guide, `.env.example`.

---

## 9. Open decisions (owner input needed before Phase 2)

Answers will be recorded in `docs/DECISIONS.md`. Items marked ★ block the next phase.

| # | Question | Default if you agree |
|---|---|---|
| D1 ✅ | Brand/domain | **JobCity.com.lk / `jobcity.com.lk`** (jobs.com.lk unavailable). Do you already own/registered it? 🟡 |
| D2 🟡 | Canonical host: `jobcity.com.lk` or `www.jobcity.com.lk`? | apex `jobcity.com.lk` |
| D3 ✅ | SRS update method | Changelog `docs/SRS_CHANGELOG.md` |
| D4 ✅ | Monetisation scope | Stage 1 AdSense → Stage 2 company ads/posts, accounts, CVs & talent search (§6.1) |
| D5 ✅ | Foreign jobs | Not at launch; later only from official/SLBFE-licensed sources |
| D6 ✅ | Figma | Owner installs the Figma plugin and signs in |
| D7 ✅ | Parallel backend work | Yes |
| D8 | Admin identity: Cloudflare Access with which login (Google/GitHub/email OTP)? How many admins/editors? | Google login, 1 admin |
| D9 | First approved job sources (URLs) and confirmation that each permits collection | You provide the list |
| D10 | Launch language: English only (Sinhala/Tamil-ready data model)? | English only |
| D11 | Expired jobs: keep a "closed" page (noindex after 30 days) or return 410 after N days? | Closed page, noindex after 30 days, 410 after 180 days |
| D12 | Jobs with no deadline: flag for review after how many days? | 30 days |
| D13 | Retention of raw scraped text / logs | 90 days raw text, 180 days logs |
| D14 | Legal owner name, contact email, (optional) address for About/Contact/Privacy | You provide |
| D15 | CMP choice for EEA/UK/CH (certified CMP) — or use Google's own "Privacy & messaging" in AdSense | Google Privacy & messaging (free) |
| D16 | Indexing API for job pages: enable later? | Later, after launch |
| D17 | Ad-free/premium page: skip? | Skip |
| D18 | Payment gateway preference for the future (PayHere / other) | Decide in Phase 11/12 |
| D19 | Email provider for alerts (later) | Decide in Phase 8 |
| D20 | GitHub: create a new repository? Public or private? | Private repo |

---

## 10. Master task checklist

### Phase 1 — Audit & planning
- [x] Read the SRS in full
- [x] Audit the repository (greenfield)
- [x] Create 12 project skills in `.agent/skills/` + `architecture-and-design-patterns` skill + root `AGENTS.md`
- [x] Verify the skills (frontmatter, activation, steps, mistakes, tests, official links)
- [x] Gap analysis, SEO plan, AdSense checklist, promotion plan, roadmap, Figma plan
- [x] Owner answers to D1, D3–D7 (06 Dec 2026)
- [x] Owner approved defaults for D2, D8–D20 (06 Dec 2026)
- [x] Write `docs/DECISIONS.md` and `docs/SRS_CHANGELOG.md`
- [x] Owner approves this plan

### Phase 2 — Figma (`https://www.figma.com/design/kcdBAScDyPPJLRWnJiaZb1`)
- [x] Design tokens (Primitives, Semantic Color, Spacing & Radius, Text Styles, Effect Styles)
- [x] Core reusable components (`Button`, `Badge`, `JobCard`, `AdSlot`)
- [x] Core screens (Desktop & Mobile Homepage, Job Detail with safe Ad separation, `/employers/advertise`, Admin Overview & Pending Queue, Admin SEO/JSON-LD & AdSense Controls)
- [ ] Owner review & approval of Figma designs before frontend UI implementation

### Phase 0 — MVP foundation (Backend/DB/Scraper in parallel per D7)
- [x] Git + monorepo scaffold (`apps/web`, `scraper`, `.github/workflows`) · [x] `.env.example` · [x] Drizzle schema (`apps/web/src/db/schema.ts`)
- [x] Repositories & Services (Repository, Adapter, Facade, Chain of Responsibility)
- [x] Public, Admin (Cloudflare Access + RBAC), and Ingestion (HMAC-SHA256) API routes
- [x] JobPosting JSON-LD builder + central SEO metadata helper
- [x] Python scraper pipeline (Strategy + Factory collectors, Gemini extractor, signed client + Circuit Breaker) + GitHub Actions CI/schedule
- [x] TypeScript `tsc --noEmit` (0 errors) & Python `pytest` (4/4 passed)
- [x] Run Drizzle migrations against Neon & seed Sri Lankan districts/categories/ad toggles (14 tables live in `ap-southeast-1`)
- [x] Build frontend UI pages (Homepage, `/jobs`, `/jobs/[slug]` with JobPosting JSON-LD, category hubs, legal pages, `/employers/advertise`, `/career-advice`, and Cloudflare-Access-protected `/admin`)

### Phases 3–10
- [ ] Tracked in detail once Phase 0 starts (each phase gets its own checklist section here).
