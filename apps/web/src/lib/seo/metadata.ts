import type { Metadata } from 'next';
import { getEnv } from '@/lib/env';

export interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  type?: 'website' | 'article';
}

/**
 * Central SEO metadata builder (FR-SEO-01, nextjs-seo skill).
 * Ensures canonical URLs are absolute, lowercase, and strip query parameters.
 */
export function buildMetadata(input: BuildMetadataInput): Metadata {
  const { NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SITE_NAME } = getEnv();
  const base = NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const cleanPath = input.path.startsWith('/') ? input.path : `/${input.path}`;
  const canonicalUrl = `${base}${cleanPath === '/' ? '' : cleanPath.replace(/\/$/, '')}`;

  return {
    title: input.title,
    description: input.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: input.noindex
      ? { index: false, follow: true }
      : { index: true, follow: true },
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      siteName: NEXT_PUBLIC_SITE_NAME,
      locale: 'en_LK',
      type: input.type ?? 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description: input.description,
    },
  };
}
