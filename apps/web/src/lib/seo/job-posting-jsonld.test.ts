import { describe, it, expect } from 'vitest';
import {
  buildJobPostingJsonLd,
  serializeJsonLd,
} from './job-posting-jsonld';
import type { PublicJobDetail } from '@/domain/job';

const baseJob: PublicJobDetail = {
  id: '00000000-0000-0000-0000-000000000001',
  shortId: 'a1b2c3d4e5',
  slug: 'software-engineer-colombo-a1b2c3d4e5',
  title: 'Software Engineer',
  companyName: 'LankaTech Solutions',
  companySlug: 'lankatech-solutions',
  categoryName: 'IT & Software',
  categorySlug: 'it-jobs',
  location: 'Colombo 03',
  district: 'Colombo',
  jobType: 'FULL_TIME',
  experienceLevel: 'MID',
  salaryMin: null,
  salaryMax: null,
  currency: null,
  salaryPeriod: null,
  deadline: '2026-12-30',
  isFeatured: false,
  isRemote: false,
  publishedAt: '2026-12-06T09:00:00.000Z',
  description: 'Build and maintain TypeScript services for Sri Lankan enterprise clients.',
  requirements: ['2+ years TypeScript'],
  applicationUrl: 'https://example.lk/careers/123',
  applicationEmail: null,
  sourceUrl: 'https://example.lk/careers/123',
  sourceName: 'Example Careers',
  status: 'PUBLISHED',
  updatedAt: '2026-12-06T09:00:00.000Z',
};

describe('FR-SEO-03 & FR-SEO-04 JobPosting JSON-LD', () => {
  it('generates valid JobPosting JSON-LD for an eligible active job without fabricating salary', () => {
    const ld = buildJobPostingJsonLd(baseJob, 'https://jobcity.com.lk', '2026-12-06');
    expect(ld).not.toBeNull();
    expect(ld?.title).toBe('Software Engineer');
    expect(ld?.hiringOrganization.name).toBe('LankaTech Solutions');
    expect(ld?.jobLocation?.address.addressCountry).toBe('LK');
    expect(ld?.validThrough).toBe('2026-12-30T23:59:59+05:30');
    expect(ld?.baseSalary).toBeUndefined();
    expect(ld?.url).toBe('https://jobcity.com.lk/jobs/software-engineer-colombo-a1b2c3d4e5');
  });

  it('omits validThrough when deadline is null (FR-LIF-04)', () => {
    const ld = buildJobPostingJsonLd(
      { ...baseJob, deadline: null },
      'https://jobcity.com.lk',
      '2026-12-06',
    );
    expect(ld).not.toBeNull();
    expect(ld?.validThrough).toBeUndefined();
  });

  it('returns null for expired jobs (FR-SEO-04)', () => {
    expect(
      buildJobPostingJsonLd({ ...baseJob, status: 'EXPIRED' }, 'https://jobcity.com.lk', '2026-12-06'),
    ).toBeNull();
    expect(
      buildJobPostingJsonLd(
        { ...baseJob, deadline: '2026-12-05' },
        'https://jobcity.com.lk',
        '2026-12-06',
      ),
    ).toBeNull();
  });

  it('returns null when company or location is unknown (FR-PUB-09)', () => {
    expect(
      buildJobPostingJsonLd({ ...baseJob, companyName: null }, 'https://jobcity.com.lk', '2026-12-06'),
    ).toBeNull();
    expect(
      buildJobPostingJsonLd(
        { ...baseJob, location: null, district: null, isRemote: false },
        'https://jobcity.com.lk',
        '2026-12-06',
      ),
    ).toBeNull();
  });

  it('escapes < characters to prevent script-tag XSS in JSON-LD (SEC-07)', () => {
    const serialized = serializeJsonLd({ description: '</script><script>alert(1)</script>' });
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script>');
  });
});
