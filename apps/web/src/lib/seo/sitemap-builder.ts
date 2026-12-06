export const SITEMAP_MAX_URLS_PER_FILE = 10_000;

export interface SitemapUrlEntry {
  path: string;
  lastmod?: Date | string | null;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeOrigin(siteUrl: string): string {
  return siteUrl.trim().replace(/\/+$/, '');
}

function normalizePath(path: string): string {
  const clean = path.split('?')[0]?.split('#')[0] ?? '/';
  if (clean === '/' || clean === '') return '';
  return clean.startsWith('/') ? clean.replace(/\/+$/, '') : `/${clean.replace(/\/+$/, '')}`;
}

function formatLastmod(lastmod?: Date | string | null): string | null {
  if (!lastmod) return null;
  const d = lastmod instanceof Date ? lastmod : new Date(lastmod);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

/**
 * Generates a valid XML Sitemap Index (`<sitemapindex>`) per sitemaps.org protocol.
 */
export function buildSitemapIndexXml(siteUrl: string, childPaths: SitemapUrlEntry[]): string {
  const origin = normalizeOrigin(siteUrl);
  const items = childPaths
    .map((entry) => {
      const loc = escapeXml(`${origin}${normalizePath(entry.path)}`);
      const lm = formatLastmod(entry.lastmod);
      return lm
        ? `  <sitemap>\n    <loc>${loc}</loc>\n    <lastmod>${escapeXml(lm)}</lastmod>\n  </sitemap>`
        : `  <sitemap>\n    <loc>${loc}</loc>\n  </sitemap>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

/**
 * Generates a valid XML URL Set (`<urlset>`) capped at SITEMAP_MAX_URLS_PER_FILE.
 * Omits `<priority>` and `<changefreq>` (ignored by Google; keeps payload lean).
 */
export function buildUrlSetXml(siteUrl: string, entries: SitemapUrlEntry[]): string {
  const origin = normalizeOrigin(siteUrl);
  const bounded = entries.slice(0, SITEMAP_MAX_URLS_PER_FILE);
  const seen = new Set<string>();
  const urlBlocks: string[] = [];

  for (const entry of bounded) {
    const canonical = `${origin}${normalizePath(entry.path)}` || `${origin}/`;
    if (seen.has(canonical)) continue;
    seen.add(canonical);

    const loc = escapeXml(canonical);
    const lm = formatLastmod(entry.lastmod);
    urlBlocks.push(
      lm
        ? `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${escapeXml(lm)}</lastmod>\n  </url>`
        : `  <url>\n    <loc>${loc}</loc>\n  </url>`,
    );
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlBlocks.join('\n')}\n</urlset>\n`;
}

export function calculateSitemapShardCount(totalCount: number): number {
  if (totalCount <= 0) return 1;
  return Math.ceil(totalCount / SITEMAP_MAX_URLS_PER_FILE);
}
