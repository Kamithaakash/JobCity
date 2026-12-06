import { describe, it, expect, vi } from 'vitest';
import { IngestionService } from './ingestion-service';
import { ValidationError } from '@/domain/errors';
import type { JobRepositoryPort } from '@/repositories/job-repository';

function makeMockRepo(overrides: Partial<JobRepositoryPort> = {}): JobRepositoryPort {
  return {
    listPublished: vi.fn(),
    findPublicBySlug: vi.fn(),
    findBySourceUrlOrHash: vi.fn().mockResolvedValue(null),
    createPendingFromIngest: vi
      .fn()
      .mockResolvedValue({ id: 'job-1', shortId: 'abc1234567', slug: 'qa-engineer-abc1234567' }),
    listByStatus: vi.fn(),
    updateFields: vi.fn(),
    transitionStatus: vi.fn(),
    expirePastDeadline: vi.fn(),
    ...overrides,
  };
}

const validPayload = {
  title: 'QA Engineer',
  company_name: 'LankaTech',
  category_slug: 'it-jobs',
  location: 'Colombo',
  district: 'Colombo',
  job_type: 'FULL_TIME',
  experience_level: 'MID',
  description: 'Manual and automated testing for web applications in Colombo.',
  raw_content: 'Raw announcement text',
  requirements: ['Playwright', 'TypeScript'],
  salary_min: null,
  salary_max: null,
  currency: null,
  salary_period: null,
  deadline: '2026-12-30',
  application_url: 'https://example.lk/jobs/qa',
  application_email: null,
  source_url: 'https://example.lk/jobs/qa',
  source_name: 'Example Careers',
  content_hash: 'b'.repeat(64),
  extraction_warnings: [],
  is_remote: false,
};

describe('FR-SRC-09 & FR-AI-06 IngestionService (SRS Acceptance #8)', () => {
  it('persists a valid candidate as PENDING via repository', async () => {
    const repo = makeMockRepo();
    const service = new IngestionService(repo);
    const res = await service.ingestCandidate(validPayload);

    expect(res.action).toBe('created');
    expect(repo.createPendingFromIngest).toHaveBeenCalledTimes(1);
  });

  it('skips duplicate source_url / content_hash without creating a second job', async () => {
    const repo = makeMockRepo({
      findBySourceUrlOrHash: vi.fn().mockResolvedValue({ id: 'existing-job-99' }),
    });
    const service = new IngestionService(repo);
    const res = await service.ingestCandidate(validPayload);

    expect(res).toEqual({ action: 'duplicate_skipped', jobId: 'existing-job-99' });
    expect(repo.createPendingFromIngest).not.toHaveBeenCalled();
  });

  it('rejects unknown fields or invalid URL schemes (SEC-05)', async () => {
    const service = new IngestionService(makeMockRepo());
    await expect(
      service.ingestCandidate({ ...validPayload, application_url: 'javascript:alert(1)' }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
