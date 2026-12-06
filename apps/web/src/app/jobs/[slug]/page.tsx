import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { buildMetadata } from '@/lib/seo/metadata';
import {
  buildJobPostingJsonLd,
  getTodayColomboYmd,
  serializeJsonLd,
} from '@/lib/seo/job-posting-jsonld';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { ShareButtons } from '@/components/ShareButtons';
import { AdSlot } from '@/components/AdSlot';

interface JobDetailProps {
  params: Promise<{ slug: string }>;
}

/**
 * Request-level deduplication via React.cache() (AGENTS.md §3).
 * Avoids running identical Neon DB queries in generateMetadata() and the page component.
 */
const getJobBySlug = cache(async (slug: string) => {
  const { DATABASE_URL } = getEnv();
  if (!DATABASE_URL) return null;
  const repo = new DrizzleJobRepository(getDb());
  return repo.findPublicBySlug(slug);
});

export async function generateMetadata({ params }: JobDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) {
    return buildMetadata({
      title: 'Vacancy Not Found',
      description: 'The requested job vacancy could not be found on JobCity.com.lk.',
      path: `/jobs/${slug}`,
      noindex: true,
    });
  }

  const locPhrase = job.location ?? job.district ?? 'Sri Lanka';
  return buildMetadata({
    title: `${job.title} Job Vacancy in ${locPhrase}`,
    description: `${job.title}${job.companyName ? ` at ${job.companyName}` : ''} in ${locPhrase}. View requirements, deadline, and official application link on JobCity.com.lk.`,
    path: `/jobs/${job.slug}`,
    noindex: job.status === 'EXPIRED',
  });
}

export default async function JobDetailPage({ params }: JobDetailProps) {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) notFound();

  const env = getEnv();
  const base = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const canonicalUrl = `${base}/jobs/${job.slug}`;
  const todayColombo = getTodayColomboYmd();
  const isExpired = job.status === 'EXPIRED' || Boolean(job.deadline && job.deadline < todayColombo);

  // Eligible JobPosting JSON-LD (automatically null for expired/incomplete jobs — FR-SEO-03/04)
  const jobPostingJsonLd = buildJobPostingJsonLd(job, base, todayColombo);
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: base },
      { '@type': 'ListItem', position: 2, name: 'Jobs', item: `${base}/jobs` },
      { '@type': 'ListItem', position: 3, name: job.title, item: canonicalUrl },
    ],
  };

  const salaryText =
    job.currency && (job.salaryMin !== null || job.salaryMax !== null)
      ? `${job.currency} ${job.salaryMin ?? ''}${job.salaryMin !== null && job.salaryMax !== null ? ' – ' : ''}${job.salaryMax ?? ''}${job.salaryPeriod ? ` / ${job.salaryPeriod.toLowerCase()}` : ''}`
      : 'Not provided in the original announcement';

  return (
    <>
      {jobPostingJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jobPostingJsonLd) }}
        />
      ) : null}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="hover:text-brand-600">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/jobs" className="hover:text-brand-600">Jobs</Link>
          <span className="mx-2">/</span>
          <span className="text-slate-700">{job.title}</span>
        </nav>

        {isExpired ? (
          <div
            role="status"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <strong>This vacancy has closed.</strong> The application deadline has passed or the
            employer is no longer accepting applications.{' '}
            <Link href="/jobs" className="font-semibold underline">
              Browse active vacancies →
            </Link>
          </div>
        ) : null}

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {job.title}
              </h1>
              <p className="mt-2 text-base text-slate-600">
                {job.companyName ?? 'Employer not provided'} ·{' '}
                {job.location ?? job.district ?? (job.isRemote ? 'Remote (Sri Lanka)' : 'Location not provided')}
              </p>
            </div>

            {/* Description & Explicit Requirements */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold text-slate-900">Vacancy Summary</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {job.description}
              </p>

              {job.requirements.length > 0 ? (
                <>
                  <h3 className="mt-6 text-base font-semibold text-slate-900">
                    Key Requirements (Explicitly Stated)
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                    {job.requirements.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>

            {/* Source Attribution & External Apply CTA (NEVER place ads adjacent to this block) */}
            <section className="rounded-xl border border-brand-500 bg-brand-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">
                How to Apply &amp; Source Attribution
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Source: <strong>{job.sourceName}</strong> ·{' '}
                <a
                  href={job.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="text-brand-600 underline"
                >
                  View original announcement
                </a>
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!isExpired && job.applicationUrl ? (
                  <a
                    href={job.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Apply on Employer Site ↗
                  </a>
                ) : !isExpired && job.applicationEmail ? (
                  <a
                    href={`mailto:${job.applicationEmail}`}
                    className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    Apply via Email ({job.applicationEmail})
                  </a>
                ) : !isExpired ? (
                  <a
                    href={job.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    View Application Details on Source ↗
                  </a>
                ) : null}
              </div>

              <div className="mt-4 border-t border-brand-100 pt-4">
                <p className="mb-2 text-xs font-medium text-slate-600">Share this vacancy:</p>
                <ShareButtons
                  jobId={job.shortId}
                  title={job.title}
                  companyName={job.companyName}
                  location={job.location ?? job.district}
                  deadline={job.deadline}
                  canonicalUrl={canonicalUrl}
                />
              </div>
            </section>

            {/* Spacer + Related link before AdSlot (>= 150px separation from Apply CTA) */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Explore More Opportunities</h2>
              <p className="mt-1 text-sm text-slate-600">
                Looking for similar roles? Browse all active vacancies across Sri Lanka.
              </p>
              <Link
                href={job.categorySlug ? `/${job.categorySlug}` : '/jobs'}
                className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline"
              >
                View more {job.categoryName ?? 'Sri Lankan'} jobs →
              </Link>
            </section>

            <div className="pt-4">
              <AdSlot slotKey="job_bottom" variant="in-article" />
            </div>
          </div>

          {/* Quick Facts Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">Vacancy Details</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Employer</dt>
                  <dd className="font-medium text-slate-900">{job.companyName ?? 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">District / Location</dt>
                  <dd className="font-medium text-slate-900">
                    {job.location ?? job.district ?? (job.isRemote ? 'Remote (Sri Lanka)' : 'Not provided')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Category</dt>
                  <dd className="font-medium text-slate-900">{job.categoryName ?? 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Employment Type</dt>
                  <dd className="font-medium text-slate-900">
                    {job.jobType ? job.jobType.replace('_', ' ') : 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Salary</dt>
                  <dd className="font-medium text-slate-900">{salaryText}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Application Deadline</dt>
                  <dd className="font-medium text-slate-900">{job.deadline ?? 'Not provided'}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
