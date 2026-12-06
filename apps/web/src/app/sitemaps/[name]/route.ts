import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { getTodayColomboYmd } from '@/lib/seo/job-posting-jsonld';
import { buildUrlSetXml, type SitemapUrlEntry } from '@/lib/seo/sitemap-builder';
import { DrizzleSeoRepository } from '@/repositories/seo-repository';

export const dynamic = 'force-dynamic';

const STATIC_PUBLIC_PATHS = [
  '/',
  '/jobs',
  '/government-jobs',
  '/private-jobs',
  '/it-jobs',
  '/internships',
  '/career-advice',
  '/employers/advertise',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms',
  '/disclaimer',
];

function xmlResponse(xml: string): Response {
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
): Promise<Response> {
  const { name } = await context.params;
  const { NEXT_PUBLIC_SITE_URL, DATABASE_URL } = getEnv();

  if (name === 'static.xml') {
    const entries: SitemapUrlEntry[] = STATIC_PUBLIC_PATHS.map((path) => ({ path }));
    return xmlResponse(buildUrlSetXml(NEXT_PUBLIC_SITE_URL, entries));
  }

  if (!DATABASE_URL) {
    return xmlResponse(buildUrlSetXml(NEXT_PUBLIC_SITE_URL, []));
  }

  const repo = new DrizzleSeoRepository(getDb());

  if (name === 'categories.xml') {
    const rows = await repo.listCategorySlugs();
    return xmlResponse(
      buildUrlSetXml(
        NEXT_PUBLIC_SITE_URL,
        rows.map((r) => ({ path: `/categories/${r.slug}` })),
      ),
    );
  }

  if (name === 'districts.xml') {
    const rows = await repo.listDistrictSlugs();
    return xmlResponse(
      buildUrlSetXml(
        NEXT_PUBLIC_SITE_URL,
        rows.map((r) => ({ path: `/districts/${r.slug}` })),
      ),
    );
  }

  if (name === 'companies.xml') {
    const rows = await repo.listCompanySitemapEntries();
    return xmlResponse(
      buildUrlSetXml(
        NEXT_PUBLIC_SITE_URL,
        rows.map((r) => ({ path: `/companies/${r.slug}`, lastmod: r.updatedAt })),
      ),
    );
  }

  const jobMatch = /^jobs-(\d+)\.xml$/.exec(name);
  if (jobMatch && jobMatch[1]) {
    const shard = Number(jobMatch[1]);
    if (shard >= 1 && shard <= 100) {
      const rows = await repo.listEligibleJobSitemapEntries(getTodayColomboYmd(), shard);
      return xmlResponse(
        buildUrlSetXml(
          NEXT_PUBLIC_SITE_URL,
          rows.map((r) => ({ path: `/jobs/${r.slug}`, lastmod: r.updatedAt })),
        ),
      );
    }
  }

  return new Response('Sitemap not found', { status: 404 });
}
