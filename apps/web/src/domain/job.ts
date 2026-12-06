import { z } from 'zod';

export const JOB_STATUSES = ['PENDING', 'PUBLISHED', 'REJECTED', 'EXPIRED'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_TYPES = [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'TEMPORARY',
  'INTERNSHIP',
  'VOLUNTEER',
  'OTHER',
] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const EXPERIENCE_LEVELS = ['ENTRY', 'MID', 'SENIOR', 'LEAD', 'EXECUTIVE', 'INTERN'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const ADMIN_ROLES = ['ADMIN', 'EDITOR'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const SALARY_PERIODS = ['HOUR', 'DAY', 'WEEK', 'MONTH', 'YEAR'] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

const safeHttpUrl = z
  .string()
  .url()
  .refine((url) => url.startsWith('https://') || url.startsWith('http://'), {
    message: 'Only http/https URLs are permitted',
  });

/**
 * Strict ingestion payload schema (SRS Appendix B & SEC-05).
 * Unknown keys are rejected; missing vacancy details must be null (never fabricated).
 */
export const ingestJobPayloadSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    company_name: z.string().trim().min(1).max(160).nullable().default(null),
    category_slug: z.string().trim().min(1).max(80).nullable().default(null),
    location: z.string().trim().min(1).max(160).nullable().default(null),
    district: z.string().trim().min(1).max(80).nullable().default(null),
    job_type: z.enum(JOB_TYPES).nullable().default(null),
    experience_level: z.enum(EXPERIENCE_LEVELS).nullable().default(null),
    description: z.string().trim().min(10).max(15000),
    raw_content: z.string().max(40000).nullable().default(null),
    requirements: z.array(z.string().trim().min(1).max(500)).max(50).default([]),
    salary_min: z.number().nonnegative().nullable().default(null),
    salary_max: z.number().nonnegative().nullable().default(null),
    currency: z.string().trim().length(3).toUpperCase().nullable().default(null),
    salary_period: z.enum(SALARY_PERIODS).nullable().default(null),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Deadline must be YYYY-MM-DD')
      .nullable()
      .default(null),
    application_url: safeHttpUrl.nullable().default(null),
    application_email: z.string().trim().email().nullable().default(null),
    source_url: safeHttpUrl,
    source_name: z.string().trim().min(1).max(120),
    content_hash: z.string().regex(/^[a-f0-9]{64}$/, 'Must be SHA-256 hex'),
    extraction_warnings: z.array(z.string().max(300)).max(20).default([]),
    is_remote: z.boolean().default(false),
  })
  .strict()
  .refine(
    (data) =>
      data.salary_min === null ||
      data.salary_max === null ||
      data.salary_max >= data.salary_min,
    { message: 'salary_max must be >= salary_min', path: ['salary_max'] },
  );

export type IngestJobPayload = z.infer<typeof ingestJobPayloadSchema>;

export const publicJobsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  jobType: z.enum(JOB_TYPES).optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type PublicJobsQuery = z.infer<typeof publicJobsQuerySchema>;

export const adminJobPatchSchema = z
  .object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(10).max(15000).optional(),
    location: z.string().trim().max(160).nullable().optional(),
    district: z.string().trim().max(80).nullable().optional(),
    jobType: z.enum(JOB_TYPES).nullable().optional(),
    experienceLevel: z.enum(EXPERIENCE_LEVELS).nullable().optional(),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    applicationUrl: safeHttpUrl.nullable().optional(),
    applicationEmail: z.string().trim().email().nullable().optional(),
    requirements: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
    salaryMin: z.number().nonnegative().nullable().optional(),
    salaryMax: z.number().nonnegative().nullable().optional(),
    currency: z.string().trim().length(3).toUpperCase().nullable().optional(),
    salaryPeriod: z.enum(SALARY_PERIODS).nullable().optional(),
    isRemote: z.boolean().optional(),
  })
  .strict();

export type AdminJobPatch = z.infer<typeof adminJobPatchSchema>;

/** Public DTO — never exposes raw_content, extraction_warnings, or internal notes (SEC-22). */
export interface PublicJobSummary {
  id: string;
  shortId: string;
  slug: string;
  title: string;
  companyName: string | null;
  companySlug: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  location: string | null;
  district: string | null;
  jobType: JobType | null;
  experienceLevel: ExperienceLevel | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  salaryPeriod: SalaryPeriod | null;
  deadline: string | null;
  isFeatured: boolean;
  isRemote: boolean;
  publishedAt: string | null;
}

export interface PublicJobDetail extends PublicJobSummary {
  description: string;
  requirements: string[];
  applicationUrl: string | null;
  applicationEmail: string | null;
  sourceUrl: string;
  sourceName: string;
  status: 'PUBLISHED' | 'EXPIRED';
  updatedAt: string;
}
