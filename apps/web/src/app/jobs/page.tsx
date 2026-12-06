import Link from 'next/link';
import type { Metadata } from 'next';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { JOB_TYPES, publicJobsQuerySchema } from '@/domain/job';
import { buildMetadata } from '@/lib/seo/metadata';
import { evaluateListingIndexability } from '@/lib/seo/indexability';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { JobCard } from '@/components/JobCard';
import { AdSlot } from '@/components/AdSlot';

interface JobsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function normalizeParams(raw: Record<string, string | string[] | undefined>) {
  const flat: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && v.trim()) flat[k] = v.trim();
  }
  const parsed = publicJobsQuerySchema.safeParse(flat);
  return parsed.success ? parsed.data : { page: 1, limit: 20 };
}

export async function generateMetadata({ searchParams }: JobsPageProps): Promise<Metadata> {
  const query = normalizeParams(await searchParams);
  const activeFilters = [query.category, query.district, query.jobType, query.experienceLevel].filter(
    Boolean,
  ).length;
  const decision = evaluateListingIndexability({
    hasFreeTextQuery: Boolean(query.q),
    activeFilterCount: activeFilters,
    activeJobCount: 1,
    page: query.page,
  });

  return buildMetadata({
    title: query.q ? `Jobs matching "${query.q}"` : 'Browse All Job Vacancies in Sri Lanka',
    description:
      'Search and filter verified Sri Lankan job vacancies by district, category, and employment type on JobCity.com.lk.',
    path: '/jobs',
    noindex: decision.action === 'noindex',
  });
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  const query = normalizeParams(await searchParams);
  const env = getEnv();

  let items: Awaited<ReturnType<DrizzleJobRepository['listPublished']>>['items'] = [];
  let total = 0;

  if (env.DATABASE_URL) {
    try {
      const repo = new DrizzleJobRepository(getDb());
      const res = await repo.listPublished(query);
      items = res.items;
      total = res.total;
    } catch {
      items = [];
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">
        {query.q ? `Search results for "${query.q}"` : 'All Job Vacancies in Sri Lanka'}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Showing {items.length} of {total} published vacancies
      </p>

      {/* Filter Bar */}
      <form
        action="/jobs"
        method="GET"
        className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4"
      >
        <div>
          <label htmlFor="q" className="block text-xs font-medium text-slate-600">
            Keyword
          </label>
          <input
            id="q"
            name="q"
            defaultValue={query.q ?? ''}
            placeholder="Title or keyword"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="district" className="block text-xs font-medium text-slate-600">
            District
          </label>
          <input
            id="district"
            name="district"
            defaultValue={query.district ?? ''}
            placeholder="e.g. Colombo, Kandy"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="jobType" className="block text-xs font-medium text-slate-600">
            Job Type
          </label>
          <select
            id="jobType"
            name="jobType"
            defaultValue={query.jobType ?? ''}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Any type</option>
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Apply Filters
          </button>
          <Link
            href="/jobs"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset
          </Link>
        </div>
      </form>

      {/* Results + Optional Sidebar Ad */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div>
          {items.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-800">No matching vacancies found.</p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing filters or browsing a category hub.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {items.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
              <Link
                href={`/jobs?page=${Math.max(1, query.page - 1)}`}
                aria-disabled={query.page <= 1}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Previous
              </Link>
              <span className="text-xs text-slate-500">
                Page {query.page} of {totalPages}
              </span>
              <Link
                href={`/jobs?page=${Math.min(totalPages, query.page + 1)}`}
                aria-disabled={query.page >= totalPages}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Next
              </Link>
            </nav>
          ) : null}
        </div>

        <aside className="hidden lg:block">
          <AdSlot slotKey="list_sidebar" variant="sidebar" />
        </aside>
      </div>
    </div>
  );
}
