import Link from 'next/link';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { buildMetadata } from '@/lib/seo/metadata';
import { serializeJsonLd } from '@/lib/seo/job-posting-jsonld';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { JobCard } from '@/components/JobCard';
import { AdSlot } from '@/components/AdSlot';
import type { PublicJobSummary } from '@/domain/job';

export const revalidate = 120;

export function generateMetadata() {
  return buildMetadata({
    title: 'Latest Job Vacancies in Sri Lanka | JobCity.com.lk',
    description:
      'Discover the latest government, private-sector, IT, and internship job opportunities in Sri Lanka. Search genuine job vacancies on JobCity.com.lk.',
    path: '/',
  });
}

const FEATURED_CATEGORIES = [
  { href: '/government-jobs', label: 'Government Jobs', style: 'bg-gov-bg text-gov-text' },
  { href: '/private-jobs', label: 'Private Sector', style: 'bg-slate-100 text-slate-700' },
  { href: '/it-jobs', label: 'IT & Software', style: 'bg-brand-50 text-brand-600' },
  { href: '/internships', label: 'Internships', style: 'bg-brand-50 text-brand-600' },
];

export default async function HomePage() {
  const env = getEnv();
  let latestJobs: PublicJobSummary[] = [];
  if (env.DATABASE_URL) {
    try {
      const repo = new DrizzleJobRepository(getDb());
      const res = await repo.listPublished({ page: 1, limit: 12 });
      latestJobs = res.items;
    } catch {
      latestJobs = [];
    }
  }

  const featuredJobs = latestJobs.filter((j) => j.isFeatured).slice(0, 3);
  const organicJobs = latestJobs.filter((j) => !j.isFeatured).slice(0, 9);

  const siteJsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'JobCity.com.lk',
      url: env.NEXT_PUBLIC_SITE_URL,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'JobCity.com.lk',
      url: env.NEXT_PUBLIC_SITE_URL,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/jobs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }}
      />

      {/* Hero Search */}
      <section className="border-b border-slate-200 bg-brand-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Latest Job Vacancies in Sri Lanka
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-600">
            Discover human-reviewed government, private-sector, IT, and internship opportunities
            across all 25 Sri Lankan districts — always free for job seekers.
          </p>

          <form
            action="/jobs"
            method="GET"
            role="search"
            aria-label="Search Sri Lankan job vacancies"
            className="mt-6 flex max-w-2xl flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row"
          >
            <label htmlFor="home-search" className="sr-only">
              Search job title, company, or keyword
            </label>
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder="Search job title, company, or keyword (e.g. Software Engineer, Colombo)..."
              className="w-full rounded-lg px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Search Jobs
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {FEATURED_CATEGORIES.map((cat) => (
              <Link
                key={cat.href}
                href={cat.href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition hover:opacity-85 ${cat.style}`}
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Vacancies (only rendered when active featured jobs exist) */}
      {featuredJobs.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Featured Vacancies (Sponsored)</h2>
            <Link href="/employers/advertise" className="text-xs font-medium text-brand-600 hover:underline">
              Promote a vacancy →
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Mid-page AdSense placement (1 slot between sections, zero CLS) */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <AdSlot slotKey="home_mid" variant="banner" />
      </div>

      {/* Latest Organic Vacancies */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Latest Vacancies</h2>
          <Link href="/jobs" className="text-sm font-semibold text-brand-600 hover:underline">
            View all jobs →
          </Link>
        </div>

        {organicJobs.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No published vacancies yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Collected vacancies appear here immediately after administrator review and approval.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organicJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
