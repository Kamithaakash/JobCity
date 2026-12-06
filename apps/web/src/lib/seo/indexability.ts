export type IndexabilityDecision =
  | { action: 'index'; robots: 'index,follow' }
  | { action: 'noindex'; robots: 'noindex,follow'; reason: string }
  | { action: 'gone'; httpStatus: 410; reason: string };

const EXPIRED_NOINDEX_GRACE_DAYS = 30;
const EXPIRED_GONE_RETENTION_DAYS = 180;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Central indexability policy for JobCity.com.lk (Decision D11 & technical-seo skill).
 */
export function evaluateJobIndexability(params: {
  status: 'PENDING' | 'PUBLISHED' | 'REJECTED' | 'EXPIRED';
  expiredAt: Date | string | null;
  now?: Date;
}): IndexabilityDecision {
  const now = params.now ?? new Date();

  if (params.status === 'PUBLISHED') {
    return { action: 'index', robots: 'index,follow' };
  }

  if (params.status === 'EXPIRED') {
    if (!params.expiredAt) {
      return { action: 'noindex', robots: 'noindex,follow', reason: 'Expired vacancy' };
    }
    const exp = params.expiredAt instanceof Date ? params.expiredAt : new Date(params.expiredAt);
    const daysElapsed = Math.floor((now.getTime() - exp.getTime()) / MS_PER_DAY);

    if (daysElapsed >= EXPIRED_GONE_RETENTION_DAYS) {
      return { action: 'gone', httpStatus: 410, reason: 'Expired beyond 180-day retention window' };
    }
    if (daysElapsed >= EXPIRED_NOINDEX_GRACE_DAYS) {
      return { action: 'noindex', robots: 'noindex,follow', reason: 'Expired beyond 30-day grace period' };
    }
    // Within 30-day grace period: closed banner shown, JobPosting JSON-LD already removed
    return { action: 'index', robots: 'index,follow' };
  }

  return { action: 'noindex', robots: 'noindex,follow', reason: 'Non-public status' };
}

/**
 * Evaluates listing/search/filter pages to prevent crawl-budget waste on thin combinations.
 */
export function evaluateListingIndexability(params: {
  hasFreeTextQuery: boolean;
  activeFilterCount: number;
  activeJobCount: number;
  page: number;
}): IndexabilityDecision {
  if (params.hasFreeTextQuery) {
    return { action: 'noindex', robots: 'noindex,follow', reason: 'Free-text search results' };
  }
  if (params.activeFilterCount > 1) {
    return { action: 'noindex', robots: 'noindex,follow', reason: 'Multi-filter combination' };
  }
  if (params.activeFilterCount === 1 && params.page > 1) {
    return { action: 'noindex', robots: 'noindex,follow', reason: 'Paginated filtered view' };
  }
  if (params.activeJobCount === 0) {
    return { action: 'noindex', robots: 'noindex,follow', reason: 'Empty listing (thin page)' };
  }
  return { action: 'index', robots: 'index,follow' };
}
