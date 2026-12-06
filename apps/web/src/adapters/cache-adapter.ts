import { revalidateTag } from 'next/cache';

export interface CacheInvalidationAdapter {
  invalidateJob(jobId: string, categorySlug?: string | null): Promise<void>;
}

/**
 * Adapter isolating Next.js cache tag revalidation (SRS §8.2, NFR-05).
 */
export class NextCacheInvalidationAdapter implements CacheInvalidationAdapter {
  async invalidateJob(jobId: string, categorySlug?: string | null): Promise<void> {
    revalidateTag(`job:${jobId}`);
    revalidateTag('jobs:list');
    revalidateTag('sitemap');
    if (categorySlug) {
      revalidateTag(`category:${categorySlug}`);
    }
  }
}
