import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { verifyHmacRequest } from '@/lib/security/hmac';
import { UnauthorizedError } from '@/domain/errors';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { NextCacheInvalidationAdapter } from '@/adapters/cache-adapter';
import { JobLifecycleService } from '@/services/job-lifecycle-service';
import { toErrorResponse } from '@/lib/http/error-response';

/**
 * Signed daily cron endpoint (SRS FR-LIF-01/02, automation-engineering skill).
 * Marks published jobs whose deadline has passed (Asia/Colombo) as EXPIRED and
 * invalidates sitemap & listing caches.
 */
export async function POST(request: Request) {
  try {
    const { CRON_HMAC_SECRET } = getEnv();
    if (!CRON_HMAC_SECRET) {
      throw new UnauthorizedError('Cron endpoint is not configured');
    }

    const rawBody = await request.text();
    const check = await verifyHmacRequest({
      secret: CRON_HMAC_SECRET,
      signatureHeader: request.headers.get('X-Signature'),
      timestampHeader: request.headers.get('X-Timestamp'),
      rawBody,
    });
    if (!check.ok) {
      throw new UnauthorizedError(check.reason ?? 'Invalid cron signature');
    }

    const service = new JobLifecycleService(
      new DrizzleJobRepository(getDb()),
      new NextCacheInvalidationAdapter(),
    );
    const result = await service.runDeadlineExpirySweep();
    return NextResponse.json({ data: result }, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
