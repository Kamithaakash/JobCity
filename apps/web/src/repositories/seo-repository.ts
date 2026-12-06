import { and, desc, eq, gte, isNull, or, sql } from 'drizzle-orm';
import type { AppDb } from '@/db/client';
import { companies, districts, jobCategories, jobs } from '@/db/schema';
import { SITEMAP_MAX_URLS_PER_FILE } from '@/lib/seo/sitemap-builder';

/**
 * Repository Pattern for SEO sitemap generation (AGENTS.md §2 & §3).
 * Strictly projects only `slug` and `updatedAt` with bounded LIMIT (<= 10,000)
 * to keep Cloudflare Workers memory well below the 128 MB cap.
 */
export class DrizzleSeoRepository {
  constructor(private readonly db: AppDb) {}

  async countEligibleActiveJobs(todayColomboYmd: string): Promise<number> {
    const rows = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(jobs)
      .where(
        and(
          eq(jobs.status, 'PUBLISHED'),
          or(isNull(jobs.deadline), gte(jobs.deadline, todayColomboYmd)),
        ),
      );
    return rows[0]?.count ?? 0;
  }

  async listEligibleJobSitemapEntries(todayColomboYmd: string, shardNumber: number) {
    const safeShard = Math.max(1, shardNumber);
    const offset = (safeShard - 1) * SITEMAP_MAX_URLS_PER_FILE;
    return this.db
      .select({ slug: jobs.slug, updatedAt: jobs.updatedAt })
      .from(jobs)
      .where(
        and(
          eq(jobs.status, 'PUBLISHED'),
          or(isNull(jobs.deadline), gte(jobs.deadline, todayColomboYmd)),
        ),
      )
      .orderBy(desc(jobs.publishedAt))
      .limit(SITEMAP_MAX_URLS_PER_FILE)
      .offset(offset);
  }

  async listCategorySlugs() {
    return this.db
      .select({ slug: jobCategories.slug })
      .from(jobCategories)
      .limit(500);
  }

  async listDistrictSlugs() {
    return this.db
      .select({ slug: districts.slug })
      .from(districts)
      .limit(100);
  }

  async listCompanySitemapEntries() {
    return this.db
      .select({ slug: companies.slug, updatedAt: companies.updatedAt })
      .from(companies)
      .limit(SITEMAP_MAX_URLS_PER_FILE);
  }
}
