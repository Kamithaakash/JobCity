import { headers } from 'next/headers';
import Link from 'next/link';
import { sql } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { jobs, adPlacements } from '@/db/schema';
import { getEnv } from '@/lib/env';
import { requireAdmin } from '@/lib/security/cf-access';
import { AdminRepository } from '@/repositories/admin-repository';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { AdminJobActions } from '@/components/admin/AdminJobActions';
import { CreateJobForm } from '@/components/admin/CreateJobForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Admin Dashboard',
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const hdrs = await headers();
  const req = new Request('https://jobcity.com.lk/admin', { headers: hdrs });

  let principal: { email: string; role: string } | null = null;
  try {
    principal = await requireAdmin(req, new AdminRepository(getDb()), 'EDITOR');
  } catch {
    principal = null;
  }

  // SRS §12.4 Access Denied state — never exposes internal details
  if (!principal) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-red-200 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            This administration area is protected by Cloudflare Access and server-side role
            authorization. Sign in with an authorized administrator account to continue.
          </p>
        </div>
      </div>
    );
  }

  const db = getDb();
  const env = getEnv();
  const jobRepo = new DrizzleJobRepository(db);

  const [pendingJobs, publishedJobs, statusCounts, slots] = await Promise.all([
    jobRepo.listByStatus('PENDING', 1, 20),
    jobRepo.listByStatus('PUBLISHED', 1, 15),
    db
      .select({ status: jobs.status, count: sql<number>`count(*)::int` })
      .from(jobs)
      .groupBy(jobs.status),
    db.select().from(adPlacements).limit(20),
  ]);

  const countMap = Object.fromEntries(statusCounts.map((r) => [r.status, r.count]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">JobCity Admin Dashboard</h1>
          <p className="text-xs text-slate-500">
            Signed in as {principal.email} ({principal.role})
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-featured-text">{countMap.PENDING ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Published Active</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{countMap.PUBLISHED ?? 0}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Expired</p>
          <p className="mt-1 text-2xl font-bold text-slate-600">{countMap.EXPIRED ?? 0}</p>
        </div>
      </div>

      {/* Pending Queue */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Pending Moderation Queue (Human Approval Required — FR-ADM-06)
        </h2>
        {pendingJobs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No pending vacancies waiting for review.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {pendingJobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{j.title}</p>
                  <p className="text-xs text-slate-500">
                    {j.sourceName} · District: {j.district ?? 'Not provided'} · Deadline:{' '}
                    {j.deadline ?? 'Not provided'} ·{' '}
                    <a
                      href={j.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-600 underline"
                    >
                      Source ↗
                    </a>
                  </p>
                </div>
                <AdminJobActions jobId={j.id} mode="pending" />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Active Published Jobs */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Recently Published Vacancies</h2>
        {publishedJobs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No published vacancies yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {publishedJobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <Link
                    href={`/jobs/${j.slug}`}
                    className="text-sm font-semibold text-slate-900 hover:text-brand-600"
                  >
                    {j.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {j.sourceName} · District: {j.district ?? 'Not provided'} · Deadline:{' '}
                    {j.deadline ?? 'Not provided'}
                  </p>
                </div>
                <AdminJobActions jobId={j.id} mode="published" />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Manual Vacancy Creation (SRS FR-ADM-03) */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">Add Vacancy Manually</h2>
        <p className="mt-1 text-xs text-slate-500">
          Add a verified Sri Lankan vacancy directly. Leave unknown fields blank — never fabricate
          missing details.
        </p>
        <CreateJobForm />
      </section>

      {/* SEO & AdSense Status */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">SEO &amp; Sitemap Status</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>Canonical Origin: {env.NEXT_PUBLIC_SITE_URL}</li>
            <li>Sitemap Index: /sitemap.xml (auto-sharded at 10,000 URLs)</li>
            <li>Robots.txt: /robots.txt (blocks /admin, /api, /auth)</li>
            <li>JobPosting JSON-LD: Emitted only for eligible active vacancies</li>
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">AdSense Placement Controls</h2>
          <p className="mt-1 text-xs text-slate-500">
            Global Env Flag (`NEXT_PUBLIC_ADSENSE_ENABLED`):{' '}
            <strong>{env.NEXT_PUBLIC_ADSENSE_ENABLED ? 'TRUE' : 'FALSE (Safe)'}</strong>
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
            {slots.map((s) => (
              <li key={s.id} className="flex items-center justify-between">
                <span>{s.label}</span>
                <span className="font-mono">{s.isEnabled ? 'ON' : 'OFF'}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
