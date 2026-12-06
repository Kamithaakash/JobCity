import { describe, it, expect } from 'vitest';
import {
  buildSitemapIndexXml,
  buildUrlSetXml,
  calculateSitemapShardCount,
  escapeXml,
} from './sitemap-builder';
import { evaluateJobIndexability, evaluateListingIndexability } from './indexability';

describe('FR-SEO-02 XML Sitemap Builder (JobCity.com.lk)', () => {
  it('generates a valid sitemap index referencing jobcity.com.lk', () => {
    const xml = buildSitemapIndexXml('https://jobcity.com.lk/', [
      { path: '/sitemaps/static.xml' },
      { path: '/sitemaps/jobs-1.xml', lastmod: '2026-12-06T10:00:00.000Z' },
    ]);
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<loc>https://jobcity.com.lk/sitemaps/static.xml</loc>');
    expect(xml).toContain('<loc>https://jobcity.com.lk/sitemaps/jobs-1.xml</loc>');
    expect(xml).toContain('<lastmod>2026-12-06T10:00:00.000Z</lastmod>');
  });

  it('deduplicates canonical URLs, strips query strings, and escapes XML characters', () => {
    const xml = buildUrlSetXml('https://jobcity.com.lk', [
      { path: '/jobs/se-123?utm_source=fb' },
      { path: '/jobs/se-123/' },
      { path: '/jobs/r&d-engineer' },
    ]);
    expect(xml.match(/<url>/g)?.length).toBe(2);
    expect(xml).toContain('<loc>https://jobcity.com.lk/jobs/se-123</loc>');
    expect(xml).toContain('<loc>https://jobcity.com.lk/jobs/r&amp;d-engineer</loc>');
    expect(escapeXml('<>"&\'')).toBe('&lt;&gt;&quot;&amp;&apos;');
  });

  it('calculates shard counts at 10,000 URLs per sitemap', () => {
    expect(calculateSitemapShardCount(0)).toBe(1);
    expect(calculateSitemapShardCount(10_000)).toBe(1);
    expect(calculateSitemapShardCount(10_001)).toBe(2);
  });
});

describe('Technical SEO Indexability Policy (D11)', () => {
  it('handles active, grace-period expired, >30d expired, and >180d expired jobs', () => {
    const now = new Date('2026-12-06T00:00:00Z');
    expect(evaluateJobIndexability({ status: 'PUBLISHED', expiredAt: null, now }).action).toBe('index');
    expect(
      evaluateJobIndexability({ status: 'EXPIRED', expiredAt: '2026-11-25T00:00:00Z', now }).action,
    ).toBe('index');
    expect(
      evaluateJobIndexability({ status: 'EXPIRED', expiredAt: '2026-10-15T00:00:00Z', now }).action,
    ).toBe('noindex');
    expect(
      evaluateJobIndexability({ status: 'EXPIRED', expiredAt: '2026-05-01T00:00:00Z', now }).action,
    ).toBe('gone');
  });

  it('sets noindex on free-text search, multi-filter combinations, and empty listings', () => {
    expect(
      evaluateListingIndexability({
        hasFreeTextQuery: true,
        activeFilterCount: 0,
        activeJobCount: 25,
        page: 1,
      }).action,
    ).toBe('noindex');
    expect(
      evaluateListingIndexability({
        hasFreeTextQuery: false,
        activeFilterCount: 2,
        activeJobCount: 10,
        page: 1,
      }).action,
    ).toBe('noindex');
    expect(
      evaluateListingIndexability({
        hasFreeTextQuery: false,
        activeFilterCount: 0,
        activeJobCount: 12,
        page: 2,
      }).action,
    ).toBe('index');
  });
});
