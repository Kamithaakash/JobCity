import { NotFoundError } from '@/domain/errors';
import type { CacheInvalidationAdapter } from '@/adapters/cache-adapter';
import type { JobRepositoryPort } from '@/repositories/job-repository';
import { getTodayColomboYmd } from '@/lib/seo/job-posting-jsonld';

/**
 * Facade Pattern for Job Lifecycle transitions (AGENTS.md §2).
 * Coordinates DB status transition + audit log + outbox event + cache tag invalidation.
 */
export class JobLifecycleService {
  constructor(
    private readonly jobsRepo: JobRepositoryPort,
    private readonly cache: CacheInvalidationAdapter,
  ) {}

  async publish(jobId: string, actorEmail: string, now = new Date()) {
    const res = await this.jobsRepo.transitionStatus({
      id: jobId,
      toStatus: 'PUBLISHED',
      actorEmail,
      eventType: 'JOB_PUBLISHED',
      now,
    });
    if (!res) throw new NotFoundError('Job not found');
    await this.cache.invalidateJob(res.id);
    return res;
  }

  async reject(jobId: string, actorEmail: string, now = new Date()) {
    const res = await this.jobsRepo.transitionStatus({
      id: jobId,
      toStatus: 'REJECTED',
      actorEmail,
      eventType: 'JOB_REJECTED',
      now,
    });
    if (!res) throw new NotFoundError('Job not found');
    return res;
  }

  async expire(jobId: string, actorEmail: string, now = new Date()) {
    const res = await this.jobsRepo.transitionStatus({
      id: jobId,
      toStatus: 'EXPIRED',
      actorEmail,
      eventType: 'JOB_EXPIRED',
      now,
    });
    if (!res) throw new NotFoundError('Job not found');
    await this.cache.invalidateJob(res.id);
    return res;
  }

  async runDeadlineExpirySweep(now = new Date()): Promise<{ expiredCount: number; cutoffDate: string }> {
    const todayColombo = getTodayColomboYmd(now);
    const expiredCount = await this.jobsRepo.expirePastDeadline(todayColombo, now);
    if (expiredCount > 0) {
      await this.cache.invalidateJob('sweep');
    }
    return { expiredCount, cutoffDate: todayColombo };
  }
}
