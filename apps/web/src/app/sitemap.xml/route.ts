import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { getTodayColomboYmd } from '@/lib/seo/job-posting-jsonld';
import {
  buildSitemapIndexXml,
  calculateSitemapShardCount,
  type SitemapUrlEntry,
} from '@/lib/seo/sitemap-builder';
import { DrizzleSeoRepository } from '@/repositories/seo-repository';

export const dynamic = 'force-dynamic';

/**
 * XML Sitemap Index at /sitemap.xml (SRS FR-SEO-02).
 * Automatically shards published job sitemaps at <= 10,000 URLs per file.
 */
export async function GET(): Promise<Response> {
  const { NEXT_PUBLIC_SITE_URL, DATABASE_URL } = getEnv();
  let jobShardCount = 1;

  if (DATABASE_URL) {
    const repo = new DrizzleSeoRepository(getDb());
    const count = await repo.countEligibleActiveJobs(getTodayColomboYmd());
    jobShardCount = calculateSitemapShardCount(count);
  }

  const children: SitemapUrlEntry[] = [
    { path: '/sitemaps/static.xml' },
    { path: '/sitemaps/categories.xml' },
    { path: '/sitemaps/districts.xml' },
    { path: '/sitemaps/companies.xml' },
  ];

  for (let i = 1; i <= jobShardCount; i++) {
    children.push({ path: `/sitemaps/jobs-${i}.xml` });
  }

  const xml = buildSitemapIndexXml(NEXT_PUBLIC_SITE_URL, children);
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
    },
  });
}
