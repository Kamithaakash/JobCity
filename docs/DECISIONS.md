# Decision Log — JobCity

Format: ID · date · decision · context · source. Open items are listed in [MASTER_PLAN.md §9](MASTER_PLAN.md).

| ID | Date | Decision | Context | Source |
|---|---|---|---|---|
| D1 | 2026-12-06 | Brand **JobCity**, domain **`jobcity.com.lk`** (updated from `jobhub.com.lk` / `jobs.com.lk` / `JobLanka`) | Final brand & domain confirmed by owner | Owner |
| D3 | 2026-12-06 | Keep `JobLanka_SRS_v1.0.pdf` as baseline; record changes in `SRS_CHANGELOG.md` | Avoid rewriting the approved baseline | Owner |
| D4 | 2026-12-06 | Staged business model: Stage 1 free job aggregation funded by AdSense; Stage 2 company ads/paid job posts, then company & job-seeker registration, CV upload, paid company talent search; all admin-managed | Changes SRS §2.4 out-of-scope items | Owner |
| D5 | 2026-12-06 | No foreign-jobs category at launch; later only official/SLBFE-licensed sources | Fraud risk | Owner |
| D6 | 2026-12-06 | Owner installs the Figma plugin; design is created directly in Figma | SRS §12 Figma mandatory | Owner |
| D7 | 2026-12-06 | Non-UI backend/DB/scraper work may run in parallel with Figma design | Greenfield project | Owner |
| D2 | 2026-12-06 | Canonical host: `https://jobcity.com.lk` (apex; `www` redirects to apex) | Default approved by owner | Owner |
| D8 | 2026-12-06 | Admin auth via Cloudflare Access (Google login, 1 admin initially) + server-side `admins` table RBAC | Default approved by owner | Owner |
| D9 | 2026-12-06 | Scaffold collector framework with fixture-based sample first; owner to supply live approved source URLs before enabling | Default approved by owner | Owner |
| D10 | 2026-12-06 | Launch language: English-first with UTF-8 Sinhala/Tamil-ready DB schema | Default approved by owner | Owner |
| D11 | 2026-12-06 | Expired jobs: show "Closed" banner, remove JobPosting JSON-LD immediately, `noindex` after 30 days, `410` after 180 days | Default approved by owner | Owner |
| D12 | 2026-12-06 | Jobs without deadline: flag for admin stale-review after 30 days (never auto-infer deadline) | Default approved by owner | Owner |
| D13 | 2026-12-06 | Data retention: 90 days raw scraped text, 180 days operational logs | Default approved by owner | Owner |
| D14 | 2026-12-06 | Visible website/brand name: **JobCity** (domain `jobcity.com.lk` used only for URLs/emails, never shown as the site name inside pages); placeholder contact `contact@jobcity.com.lk` | Confirmed by owner | Owner |
| D15 | 2026-12-06 | Consent for EEA/UK/CH: Google Privacy & Messaging (certified CMP) + Consent Mode v2 | Default approved by owner | Owner |
| D16 | 2026-12-06 | Google Indexing API: optional, enable only after launch and owner approval (JobPosting URLs only) | Default approved by owner | Owner |
| D17 | 2026-12-06 | Ad-free/premium seeker page: skipped (not justified for free job-seeker audience) | Default approved by owner | Owner |
| D20 | 2026-12-06 | Git repository initialized locally (private repo recommended when pushed) | Default approved by owner | Owner |
