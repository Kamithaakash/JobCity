import Link from 'next/link';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { JobCard } from '@/components/JobCard';
import { AdSlot } from '@/components/AdSlot';
import type { PublicJobSummary } from '@/domain/job';

interface CategoryHubProps {
  slug: string;
  heading: string;
  intro: string;
}

export async function CategoryHubPage({ slug, heading, intro }: CategoryHubProps) {
  const env = getEnv();
  let items: PublicJobSummary[] = [];
  let total = 0;

  if (env.DATABASE_URL) {
    try {
      const repo = new DrizzleJobRepository(getDb());
      const res = await repo.listPublished({ category: slug, page: 1, limit: 24 });
      items = res.items;
      total = res.total;
    } catch {
      items = [];
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:text-brand-600">Home</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-700">{heading}</span>
      </nav>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">{heading}</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">{intro}</p>
      <p className="mt-2 text-xs text-slate-500">{total} active vacancies</p>

      {items.length === 0 ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">No active vacancies in this category right now.</p>
          <Link href="/jobs" className="mt-2 inline-block text-xs font-semibold text-brand-600 hover:underline">
            Browse all Sri Lankan vacancies →
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      <div className="mt-10">
        <AdSlot slotKey="list_inline" variant="banner" />
      </div>
    </div>
  );
}
