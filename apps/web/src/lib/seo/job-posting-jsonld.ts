import type { JobType, PublicJobDetail, SalaryPeriod } from '@/domain/job';

const EMPLOYMENT_TYPE_MAP: Record<JobType, string> = {
  FULL_TIME: 'FULL_TIME',
  PART_TIME: 'PART_TIME',
  CONTRACT: 'CONTRACTOR',
  TEMPORARY: 'TEMPORARY',
  INTERNSHIP: 'INTERN',
  VOLUNTEER: 'VOLUNTEER',
  OTHER: 'OTHER',
};

const SALARY_UNIT_MAP: Record<SalaryPeriod, string> = {
  HOUR: 'HOUR',
  DAY: 'DAY',
  WEEK: 'WEEK',
  MONTH: 'MONTH',
  YEAR: 'YEAR',
};

export interface JobPostingJsonLd {
  '@context': 'https://schema.org/';
  '@type': 'JobPosting';
  title: string;
  description: string;
  datePosted: string;
  validThrough?: string;
  employmentType?: string;
  hiringOrganization: {
    '@type': 'Organization';
    name: string;
  };
  jobLocation?: {
    '@type': 'Place';
    address: {
      '@type': 'PostalAddress';
      addressLocality?: string;
      addressRegion?: string;
      addressCountry: 'LK';
    };
  };
  jobLocationType?: 'TELECOMMUTE';
  applicantLocationRequirements?: {
    '@type': 'Country';
    name: 'Sri Lanka';
  };
  baseSalary?: {
    '@type': 'MonetaryAmount';
    currency: string;
    value: {
      '@type': 'QuantitativeValue';
      minValue?: number;
      maxValue?: number;
      unitText: string;
    };
  };
  identifier: {
    '@type': 'PropertyValue';
    name: string;
    value: string;
  };
  url: string;
}

/**
 * Pure Schema.org JobPosting JSON-LD builder (SRS FR-SEO-03, FR-SEO-04, FR-PUB-09, FR-LIF-04).
 * Returns `null` if ANY eligibility gate fails — never fabricates missing fields.
 */
export function buildJobPostingJsonLd(
  job: PublicJobDetail,
  siteUrl: string,
  todayColomboYmd: string,
): JobPostingJsonLd | null {
  // Gate 1: Must be PUBLISHED and not expired
  if (job.status !== 'PUBLISHED' || !job.publishedAt) return null;
  if (job.deadline && job.deadline < todayColomboYmd) return null;

  // Gate 2: Required visible fields
  if (!job.title.trim() || !job.description.trim()) return null;

  // Gate 3: hiringOrganization must be genuinely known (never fabricate)
  if (!job.companyName || !job.companyName.trim()) return null;

  // Gate 4: Location or explicit remote required
  const hasLocation = Boolean(job.location?.trim() || job.district?.trim());
  if (!hasLocation && !job.isRemote) return null;

  const base = siteUrl.replace(/\/$/, '');
  const jsonLd: JobPostingJsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title.trim(),
    description: job.description.trim(),
    datePosted: job.publishedAt,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.companyName.trim(),
    },
    identifier: {
      '@type': 'PropertyValue',
      name: 'JobCity.com.lk',
      value: job.shortId,
    },
    url: `${base}/jobs/${job.slug}`,
  };

  // Optional validThrough — omitted if null (FR-LIF-04)
  if (job.deadline) {
    jsonLd.validThrough = `${job.deadline}T23:59:59+05:30`;
  }

  if (job.jobType) {
    jsonLd.employmentType = EMPLOYMENT_TYPE_MAP[job.jobType];
  }

  if (hasLocation) {
    jsonLd.jobLocation = {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        ...(job.location ? { addressLocality: job.location.trim() } : {}),
        ...(job.district ? { addressRegion: job.district.trim() } : {}),
        addressCountry: 'LK',
      },
    };
  }

  if (job.isRemote) {
    jsonLd.jobLocationType = 'TELECOMMUTE';
    jsonLd.applicantLocationRequirements = {
      '@type': 'Country',
      name: 'Sri Lanka',
    };
  }

  // Only emit baseSalary when explicitly provided by source
  if (job.currency && (job.salaryMin !== null || job.salaryMax !== null)) {
    jsonLd.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: job.currency,
      value: {
        '@type': 'QuantitativeValue',
        ...(job.salaryMin !== null ? { minValue: job.salaryMin } : {}),
        ...(job.salaryMax !== null ? { maxValue: job.salaryMax } : {}),
        unitText: job.salaryPeriod ? SALARY_UNIT_MAP[job.salaryPeriod] : 'MONTH',
      },
    };
  }

  return jsonLd;
}

/**
 * Safely serializes JSON-LD for `<script type="application/ld+json">`, preventing `</script>` XSS.
 */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function getTodayColomboYmd(now = new Date()): string {
  // Asia/Colombo is UTC+05:30 (no DST)
  const colomboMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(colomboMs).toISOString().slice(0, 10);
}
