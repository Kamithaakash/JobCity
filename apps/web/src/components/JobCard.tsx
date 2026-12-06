import Link from 'next/link';
import type { PublicJobSummary } from '@/domain/job';

interface JobCardProps {
  job: PublicJobSummary;
  closed?: boolean;
}

const JOB_TYPE_LABELS: Record<string, string> = {
  FULL_TIME: 'Full-Time',
  PART_TIME: 'Part-Time',
  CONTRACT: 'Contract',
  TEMPORARY: 'Temporary',
  INTERNSHIP: 'Internship',
  VOLUNTEER: 'Volunteer',
  OTHER: 'Other',
};

/**
 * Reusable JobCard matching Figma component set (`Standard`, `Featured`, `Closed`).
 * Featured cards always display an amber surface + explicit "Featured" text badge.
 */
export function JobCard({ job, closed = false }: JobCardProps) {
  const surface = closed
    ? 'border-slate-200 bg-slate-100'
    : job.isFeatured
      ? 'border-featured-border bg-featured-bg border-[1.5px]'
      : 'border-slate-200 bg-white';

  return (
    <article
      className={`flex flex-col justify-between rounded-xl border p-5 shadow-sm transition hover:border-brand-500 ${surface}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold leading-snug text-slate-900">
            <Link href={`/jobs/${job.slug}`} className="hover:text-brand-600">
              {job.title}
            </Link>
          </h3>
          {closed ? (
            <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
              Closed
            </span>
          ) : job.isFeatured ? (
            <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-featured-text">
              Featured
            </span>
          ) : job.jobType ? (
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {JOB_TYPE_LABELS[job.jobType] ?? job.jobType}
            </span>
          ) : null}
        </div>

        <p className="mt-1.5 text-sm font-medium text-slate-600">
          {job.companyName ?? 'Employer not provided'}
          {' · '}
          {job.location ?? job.district ?? (job.isRemote ? 'Remote (Sri Lanka)' : 'Location not provided')}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {job.categoryName ? <span>{job.categoryName}</span> : null}
        {job.categoryName ? <span aria-hidden="true">·</span> : null}
        <span>{job.deadline ? `Deadline: ${job.deadline}` : 'Deadline: Not provided'}</span>
      </div>
    </article>
  );
}
