# Deployment, Hosting & Google Indexing Checklist — JobCity (`jobcity.com.lk`)

- **Hosting:** Cloudflare Workers (Free tier) via `@opennextjs/cloudflare` (SRS §8.1, §14.2)
- **Database:** Neon PostgreSQL (`ap-southeast-1`, Free tier)
- **Admin Protection:** Cloudflare Access (Zero Trust Free tier)
- **Canonical URL:** `https://jobcity.com.lk` (`www.jobcity.com.lk` redirects 308 → apex)

> **Security Rule (SRS SEC-01):** Never commit secrets to Git. Rotate your Neon password before going live in production, and store all secrets in Cloudflare Workers Secrets only.

---

## Step 1 — Add `jobcity.com.lk` to Cloudflare DNS
1. Sign in to [dash.cloudflare.com](https://dash.cloudflare.com) → **Add a domain** → enter `jobcity.com.lk` → choose the **Free** plan.
2. Copy the 2 Cloudflare nameservers shown by Cloudflare.
3. Log in to your `.lk` domain registrar (e.g. LK Domain Registry / your reseller) and replace the domain's nameservers with the 2 Cloudflare nameservers.
4. Wait for Cloudflare to show **Active** (usually 15 min – 2 hours).
5. In Cloudflare → **SSL/TLS → Overview**, set encryption mode to **Full (strict)**, and under **Edge Certificates** enable **Always Use HTTPS**.

---

## Step 2 — Deploy `apps/web` to Cloudflare Workers
You can deploy either from Cloudflare's GitHub integration or from your terminal with Wrangler:

### Option A: GitHub Auto-Deploy (Recommended)
1. In Cloudflare Dashboard → **Workers & Pages → Create → Workers → Connect to Git**.
2. Select `Kamithaakash/JobCity` (`main` branch).
3. Configure build settings:
   - **Root directory:** `apps/web`
   - **Build command:** `npx @opennextjs/cloudflare build`
   - **Deploy command:** `npx wrangler deploy`
4. Add **Secrets** under Worker **Settings → Variables and Secrets** (never in `wrangler.jsonc`):
   - `DATABASE_URL` (your rotated Neon production connection string)
   - `INGESTION_HMAC_SECRET` (64-char random hex)
   - `CRON_HMAC_SECRET` (64-char random hex)
   - `CF_ACCESS_TEAM_DOMAIN` & `CF_ACCESS_AUD` (from Step 4 below)
   - *(Optional)* `GOOGLE_SITE_VERIFICATION` (if using HTML meta instead of DNS TXT)
5. Under Worker **Settings → Domains & Routes**, add Custom Domain **`jobcity.com.lk`**.
6. Under **Rules → Redirect Rules**, add a permanent (`308`) redirect from `www.jobcity.com.lk/*` → `https://jobcity.com.lk/$1`.

---

## Step 3 — Protect `/admin` with Cloudflare Access (SRS SEC-02/03)
1. In Cloudflare Dashboard → **Zero Trust → Access → Applications → Add an application → Self-hosted**.
2. Application domain: `jobcity.com.lk`, Path: `admin` (and add a second path `/api/v1/admin`).
3. Create an **Allow** policy for your admin Google email address only.
4. Copy the **Application Audience (AUD) Tag** and your **Team Domain** (`https://<your-team>.cloudflareaccess.com`) into Cloudflare Worker Secrets (`CF_ACCESS_AUD`, `CF_ACCESS_TEAM_DOMAIN`).
5. Insert your admin email into the Neon `admins` table (`role = 'ADMIN'`, `is_active = true`).

---

## Step 4 — Verify Production SEO Endpoints Before Submitting to Google
Once `https://jobcity.com.lk` is live, verify every URL returns HTTP `200` with HTTPS:
- `https://jobcity.com.lk/` (check `<title>Latest Job Vacancies in Sri Lanka | JobCity</title>`)
- `https://jobcity.com.lk/robots.txt` (confirms `Sitemap: https://jobcity.com.lk/sitemap.xml`, disallows `/admin`, `/api/`)
- `https://jobcity.com.lk/sitemap.xml` (valid XML `<sitemapindex>`)
- `https://jobcity.com.lk/sitemaps/static.xml` and `/sitemaps/jobs-1.xml`
- `https://jobcity.com.lk/admin` (confirms Cloudflare Access login wall / `Access Denied`)
- `https://www.jobcity.com.lk/` (confirms `308` redirect to `https://jobcity.com.lk/`)

---

## Step 5 — Google Search Console & Indexing Setup
1. Open [Google Search Console](https://search.google.com/search-console) → **Add property** → choose **Domain** → enter `jobcity.com.lk`.
2. Google gives you a `google-site-verification=...` TXT record.
3. Add that TXT record in Cloudflare DNS for `jobcity.com.lk` → click **Verify** in Search Console.
4. Go to **Sitemaps** in Search Console → submit `https://jobcity.com.lk/sitemap.xml`.
5. Publish your first 5–10 genuine, human-reviewed Sri Lankan job vacancies from `/admin`.
6. Use **URL Inspection** in Search Console on:
   - `https://jobcity.com.lk/`
   - `https://jobcity.com.lk/government-jobs`
   - 2–3 published `/jobs/<slug>` pages
   Click **Test Live URL** → confirm crawlable HTML + valid `JobPosting` structured data → click **Request Indexing** (sparingly, for these initial URLs only).
7. Run 2 published job URLs through [Google Rich Results Test](https://search.google.com/test/rich-results) and confirm **0 errors** on `JobPosting`.

---

## Step 6 — Before Applying to Google AdSense (Do NOT apply on an empty site)
- Publish at least **20–30 genuine, active Sri Lankan vacancies** and **5–10 original Career Advice guides**.
- Fill in your real owner/contact details on `/about`, `/contact`, and `/privacy-policy`.
- Keep `NEXT_PUBLIC_ADSENSE_ENABLED=false` until your AdSense account approves `jobcity.com.lk`.
