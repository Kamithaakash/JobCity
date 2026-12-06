import { and, desc, eq, ilike, lte, or, sql, type SQL } from 'drizzle-orm';
import type { AppDb } from '@/db/client';
import {
  auditLog,
  companies,
  jobCategories,
  jobs,
  outboxEvents,
} from '@/db/schema';
import type {
  AdminJobPatch,
  IngestJobPayload,
  JobStatus,
  PublicJobDetail,
  PublicJobSummary,
  PublicJobsQuery,
} from '@/domain/job';
import { buildJobSlug, generateShortId } from '@/lib/seo/slug';

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export interface JobRepositoryPort {
  listPublished(query: PublicJobsQuery): Promise<PaginatedResult<PublicJobSummary>>;
  findPublicBySlug(slug: string): Promise<PublicJobDetail | null>;
  findBySourceUrlOrHash(sourceUrl: string, contentHash: string): Promise<{ id: string } | null>;
  createPendingFromIngest(payload: IngestJobPayload): Promise<{ id: string; shortId: string; slug: string }>;
  listByStatus(status: JobStatus, page: number, limit: number): Promise<unknown[]>;
  updateFields(id: string, patch: AdminJobPatch): Promise<{ id: string } | null>;
  transitionStatus(params: {
    id: string;
    toStatus: JobStatus;
    actorEmail: string;
    eventType: string;
    now: Date;
  }): Promise<{ id: string; slug: string; status: JobStatus } | null>;
  expirePastDeadline(todayColomboYmd: string, now: Date): Promise<number>;
}

/**
 * Repository Pattern for `jobs` (AGENTS.md §2 & §3).
 * Public methods strictly project safe columns (NEVER `rawContent` or internal warnings)
 * and enforce bounded `LIMIT` to protect Cloudflare Workers 128 MB RAM.
 */
export class DrizzleJobRepository implements JobRepositoryPort {
  constructor(private readonly db: AppDb) {}

  async listPublished(query: PublicJobsQuery): Promise<PaginatedResult<PublicJobSummary>> {
    const conditions: SQL[] = [eq(jobs.status, 'PUBLISHED')];

    if (query.q) {
      const pattern = `%${query.q}%`;
      const searchCond = or(ilike(jobs.title, pattern), ilike(jobs.description, pattern));
      if (searchCond) conditions.push(searchCond);
    }
    if (query.district) conditions.push(eq(jobs.district, query.district));
    if (query.jobType) conditions.push(eq(jobs.jobType, query.jobType));
    if (query.experienceLevel) conditions.push(eq(jobs.experienceLevel, query.experienceLevel));
    if (query.category) conditions.push(eq(jobCategories.slug, query.category));

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;

    const [rows, countRows] = await Promise.all([
      this.db
        .select({
          id: jobs.id,
          shortId: jobs.shortId,
          slug: jobs.slug,
          title: jobs.title,
          companyName: companies.name,
          companySlug: companies.slug,
          categoryName: jobCategories.name,
          categorySlug: jobCategories.slug,
          location: jobs.location,
          district: jobs.district,
          jobType: jobs.jobType,
          experienceLevel: jobs.experienceLevel,
          salaryMin: jobs.salaryMin,
          salaryMax: jobs.salaryMax,
          currency: jobs.currency,
          salaryPeriod: jobs.salaryPeriod,
          deadline: jobs.deadline,
          isFeatured: jobs.isFeatured,
          isRemote: jobs.isRemote,
          publishedAt: jobs.publishedAt,
        })
        .from(jobs)
        .leftJoin(companies, eq(jobs.companyId, companies.id))
        .leftJoin(jobCategories, eq(jobs.categoryId, jobCategories.id))
        .where(whereClause)
        .orderBy(desc(jobs.publishedAt))
        .limit(query.limit)
        .offset(offset),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(jobs)
        .leftJoin(jobCategories, eq(jobs.categoryId, jobCategories.id))
        .where(whereClause),
    ]);

    return {
      items: rows.map((r) => ({
        ...r,
        salaryMin: r.salaryMin !== null ? Number(r.salaryMin) : null,
        salaryMax: r.salaryMax !== null ? Number(r.salaryMax) : null,
        publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      })),
      page: query.page,
      limit: query.limit,
      total: countRows[0]?.count ?? 0,
    };
  }

  async findPublicBySlug(slug: string): Promise<PublicJobDetail | null> {
    const rows = await this.db
      .select({
        id: jobs.id,
        shortId: jobs.shortId,
        slug: jobs.slug,
        title: jobs.title,
        companyName: companies.name,
        companySlug: companies.slug,
        categoryName: jobCategories.name,
        categorySlug: jobCategories.slug,
        location: jobs.location,
        district: jobs.district,
        jobType: jobs.jobType,
        experienceLevel: jobs.experienceLevel,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        currency: jobs.currency,
        salaryPeriod: jobs.salaryPeriod,
        deadline: jobs.deadline,
        isFeatured: jobs.isFeatured,
        isRemote: jobs.isRemote,
        publishedAt: jobs.publishedAt,
        description: jobs.description,
        requirements: jobs.requirements,
        applicationUrl: jobs.applicationUrl,
        applicationEmail: jobs.applicationEmail,
        sourceUrl: jobs.sourceUrl,
        sourceName: jobs.sourceName,
        status: jobs.status,
        updatedAt: jobs.updatedAt,
      })
      .from(jobs)
      .leftJoin(companies, eq(jobs.companyId, companies.id))
      .leftJoin(jobCategories, eq(jobs.categoryId, jobCategories.id))
      .where(
        and(
          eq(jobs.slug, slug),
          or(eq(jobs.status, 'PUBLISHED'), eq(jobs.status, 'EXPIRED')),
        ),
      )
      .limit(1);

    const r = rows[0];
    if (!r || (r.status !== 'PUBLISHED' && r.status !== 'EXPIRED')) return null;

    return {
      ...r,
      status: r.status,
      salaryMin: r.salaryMin !== null ? Number(r.salaryMin) : null,
      salaryMax: r.salaryMax !== null ? Number(r.salaryMax) : null,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  async findBySourceUrlOrHash(sourceUrl: string, contentHash: string): Promise<{ id: string } | null> {
    const rows = await this.db
      .select({ id: jobs.id })
      .from(jobs)
      .where(or(eq(jobs.sourceUrl, sourceUrl), eq(jobs.contentHash, contentHash)))
      .limit(1);
    return rows[0] ?? null;
  }

  async createPendingFromIngest(
    payload: IngestJobPayload,
  ): Promise<{ id: string; shortId: string; slug: string }> {
    const shortId = generateShortId();
    const slug = buildJobSlug({
      title: payload.title,
      location: payload.location ?? payload.district,
      shortId,
    });

    const inserted = await this.db
      .insert(jobs)
      .values({
        shortId,
        slug,
        title: payload.title,
        description: payload.description,
        rawContent: payload.raw_content,
        requirements: payload.requirements,
        location: payload.location,
        district: payload.district,
        jobType: payload.job_type,
        experienceLevel: payload.experience_level,
        salaryMin: payload.salary_min !== null ? String(payload.salary_min) : null,
        salaryMax: payload.salary_max !== null ? String(payload.salary_max) : null,
        currency: payload.currency,
        salaryPeriod: payload.salary_period,
        deadline: payload.deadline,
        applicationUrl: payload.application_url,
        applicationEmail: payload.application_email,
        sourceUrl: payload.source_url,
        sourceName: payload.source_name,
        contentHash: payload.content_hash,
        extractionWarnings: payload.extraction_warnings,
        isRemote: payload.is_remote,
        status: 'PENDING', // Human approval gate (FR-ADM-06, FR-SRC-09)
      })
      .returning({ id: jobs.id, shortId: jobs.shortId, slug: jobs.slug });

    const row = inserted[0];
    if (!row) throw new Error('Failed to insert pending job');
    return row;
  }

  async listByStatus(status: JobStatus, page: number, limit: number) {
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const offset = (Math.max(page, 1) - 1) * safeLimit;
    return this.db
      .select({
        id: jobs.id,
        shortId: jobs.shortId,
        slug: jobs.slug,
        title: jobs.title,
        sourceName: jobs.sourceName,
        sourceUrl: jobs.sourceUrl,
        district: jobs.district,
        deadline: jobs.deadline,
        status: jobs.status,
        extractionWarnings: jobs.extractionWarnings,
        createdAt: jobs.createdAt,
        publishedAt: jobs.publishedAt,
      })
      .from(jobs)
      .where(eq(jobs.status, status))
      .orderBy(desc(jobs.createdAt))
      .limit(safeLimit)
      .offset(offset);
  }

  async updateFields(id: string, patch: AdminJobPatch): Promise<{ id: string } | null> {
    const updated = await this.db
      .update(jobs)
      .set({
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.description !== undefined ? { description: patch.description } : {}),
        ...(patch.location !== undefined ? { location: patch.location } : {}),
        ...(patch.district !== undefined ? { district: patch.district } : {}),
        ...(patch.jobType !== undefined ? { jobType: patch.jobType } : {}),
        ...(patch.experienceLevel !== undefined ? { experienceLevel: patch.experienceLevel } : {}),
        ...(patch.deadline !== undefined ? { deadline: patch.deadline } : {}),
        ...(patch.applicationUrl !== undefined ? { applicationUrl: patch.applicationUrl } : {}),
        ...(patch.applicationEmail !== undefined ? { applicationEmail: patch.applicationEmail } : {}),
        ...(patch.requirements !== undefined ? { requirements: patch.requirements } : {}),
        ...(patch.salaryMin !== undefined
          ? { salaryMin: patch.salaryMin !== null ? String(patch.salaryMin) : null }
          : {}),
        ...(patch.salaryMax !== undefined
          ? { salaryMax: patch.salaryMax !== null ? String(patch.salaryMax) : null }
          : {}),
        ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
        ...(patch.salaryPeriod !== undefined ? { salaryPeriod: patch.salaryPeriod } : {}),
        ...(patch.isRemote !== undefined ? { isRemote: patch.isRemote } : {}),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id))
      .returning({ id: jobs.id });
    return updated[0] ?? null;
  }

  async transitionStatus(params: {
    id: string;
    toStatus: JobStatus;
    actorEmail: string;
    eventType: string;
    now: Date;
  }): Promise<{ id: string; slug: string; status: JobStatus } | null> {
    const updated = await this.db
      .update(jobs)
      .set({
        status: params.toStatus,
        ...(params.toStatus === 'PUBLISHED' ? { publishedAt: params.now } : {}),
        ...(params.toStatus === 'EXPIRED' ? { expiredAt: params.now, isFeatured: false } : {}),
        updatedAt: params.now,
      })
      .where(eq(jobs.id, params.id))
      .returning({ id: jobs.id, slug: jobs.slug, status: jobs.status });

    const row = updated[0];
    if (!row) return null;

    await Promise.all([
      this.db.insert(auditLog).values({
        actorEmail: params.actorEmail,
        action: params.eventType,
        entityType: 'job',
        entityId: row.id,
        metadata: { toStatus: params.toStatus },
      }),
      this.db
        .insert(outboxEvents)
        .values({
          eventType: params.eventType,
          aggregateId: row.id,
          idempotencyKey: `${params.eventType}:${row.id}:${params.now.toISOString()}`,
          payload: { jobId: row.id, slug: row.slug, status: row.status },
        })
        .onConflictDoNothing(),
    ]);

    return row;
  }

  async expirePastDeadline(todayColomboYmd: string, now: Date): Promise<number> {
    const expired = await this.db
      .update(jobs)
      .set({ status: 'EXPIRED', expiredAt: now, isFeatured: false, updatedAt: now })
      .where(and(eq(jobs.status, 'PUBLISHED'), lte(jobs.deadline, todayColomboYmd)))
      .returning({ id: jobs.id });
    return expired.length;
  }
}
