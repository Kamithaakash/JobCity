'use client';

export type AnalyticsEventName =
  | 'view_job'
  | 'search_jobs'
  | 'filter_jobs'
  | 'click_apply'
  | 'share_job'
  | 'subscribe_job_alert'
  | 'employer_contact'
  | 'view_featured_job';

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+94|0)\d{9}\b/g;

export function scrubPii(input: string): string {
  return input.replace(EMAIL_RE, '[redacted]').replace(PHONE_RE, '[redacted]').slice(0, 100);
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Privacy-conscious GA4 event tracker (analytics-and-reporting skill).
 * No-op in development or when NEXT_PUBLIC_GA_MEASUREMENT_ID is unset.
 */
export function trackEvent(
  event: AnalyticsEventName,
  params: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;
  if (!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID) return;
  if (typeof window.gtag !== 'function') return;

  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    clean[k] = typeof v === 'string' ? scrubPii(v) : v;
  }
  window.gtag('event', event, clean);
}
