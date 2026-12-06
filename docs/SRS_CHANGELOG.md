# SRS Changelog — v1.0 → v1.1 (deltas)

Baseline: `JobLanka_SRS_v1.0.pdf` (06 Dec 2026). The PDF is unchanged; this file records approved deltas.
Where this file conflicts with the PDF, **this file wins**.

## v1.1-draft (06 Dec 2026)

| # | SRS section | Change | Decision |
|---|---|---|---|
| 1 | Whole document | Product name "JobLanka" → **JobCity.com.lk**; domain `jobcity.com.lk` (supersedes earlier `jobs.com.lk` / `jobhub.com.lk` working names) | D1 |
| 2 | §16.1 Open decisions | "Final brand name, logo and domain" → name and domain resolved; logo still open | D1 |
| 3 | §2.4 Out of scope | "Employer self-service accounts and paid job postings" moves to **Stage 2** (post-launch), admin-managed first | D4 |
| 4 | §2.4 / SEC-19 / §17 | Candidate registration and CV storage become a **Stage 2c** feature. SEC-19 still applies to Stage 1. Stage 2c needs a separately approved privacy & security design before implementation | D4 |
| 5 | §2.3 In scope | Added: career advice section with editorial workflow; Disclaimer page; `/employers/advertise`; GA4 with consent; AdSense components (production-only, consent-aware) | Master Prompt, pending approval of plan |
| 6 | §5.1 Categories | Foreign jobs excluded at launch | D5 |
| 7 | §4.2 Later releases | Job alerts (email) planned after Stage 1 core; provider requires approval | Master Prompt |
