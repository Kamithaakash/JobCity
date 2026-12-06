import type { MetadataRoute } from 'next';
import { getEnv } from '@/lib/env';

/**
 * Generates /robots.txt (SRS FR-SEO-02, technical-seo skill).
 * Note: robots.txt is NOT access control; /admin and /api are protected server-side.
 */
export default function robots(): MetadataRoute.Robots {
  const { NEXT_PUBLIC_SITE_URL } = getEnv();
  const base = NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/auth',
          '/auth/',
          '/employer/dashboard',
          '/*?*sort=',
          '/*?*utm_',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
