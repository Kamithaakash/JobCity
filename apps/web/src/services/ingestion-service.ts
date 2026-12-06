import { ingestJobPayloadSchema, type IngestJobPayload } from '@/domain/job';
import { ValidationError } from '@/domain/errors';
import type { JobRepositoryPort } from '@/repositories/job-repository';

export interface IngestResult {
  action: 'created' | 'duplicate_skipped';
  jobId: string;
  slug?: string;
}

/**
 * Ingestion Pipeline (Chain of Responsibility: validate -> dedupe -> persist PENDING).
 * Enforces SRS FR-SRC-09 & FR-ADM-06: scraper can NEVER publish jobs directly.
 */
export class IngestionService {
  constructor(private readonly jobsRepo: JobRepositoryPort) {}

  async ingestCandidate(rawPayload: unknown): Promise<IngestResult> {
    const parsed = ingestJobPayloadSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new ValidationError(msg);
    }

    const payload: IngestJobPayload = parsed.data;

    // Exact duplicate check (SRS FR-AI-06, Acceptance Test #8)
    const existing = await this.jobsRepo.findBySourceUrlOrHash(
      payload.source_url,
      payload.content_hash,
    );
    if (existing) {
      return { action: 'duplicate_skipped', jobId: existing.id };
    }

    const created = await this.jobsRepo.createPendingFromIngest(payload);
    return { action: 'created', jobId: created.id, slug: created.slug };
  }
}
