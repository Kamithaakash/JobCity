import { getEnv } from '@/lib/env';

/**
 * Env-driven /ads.txt for Google AdSense (never hardcodes real publisher IDs).
 */
export function GET(): Response {
  const { NEXT_PUBLIC_ADSENSE_CLIENT_ID } = getEnv();
  const pubId = NEXT_PUBLIC_ADSENSE_CLIENT_ID?.replace(/^ca-/, '').trim();

  if (!pubId || pubId.includes('XXXX') || !/^pub-\d{10,20}$/.test(pubId)) {
    return new Response('# AdSense publisher ID not configured yet\n', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const body = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600',
    },
  });
}
