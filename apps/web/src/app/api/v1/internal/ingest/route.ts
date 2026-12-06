import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getEnv } from '@/lib/env';
import { verifyHmacRequest } from '@/lib/security/hmac';
import { UnauthorizedError, ValidationError } from '@/domain/errors';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { IngestionService } from '@/services/ingestion-service';
import { toErrorResponse } from '@/lib/http/error-response';

/**
 * Protected scraper ingestion endpoint (SRS Appendix A, FR-SRC-09, SEC-04).
 * Requires valid HMAC-SHA256 signature (`X-Signature`, `X-Timestamp`).
 * Always persists candidates as PENDING — never publishes directly.
 */
export async function POST(request: Request) {
  try {
    const { INGESTION_HMAC_SECRET } = getEnv();
    if (!INGESTION_HMAC_SECRET) {
      throw new UnauthorizedError('Ingestion endpoint is not configured');
    }

    const rawBody = await request.text();
    const check = await verifyHmacRequest({
      secret: INGESTION_HMAC_SECRET,
      signatureHeader: request.headers.get('X-Signature'),
      timestampHeader: request.headers.get('X-Timestamp'),
      rawBody,
    });
    if (!check.ok) {
      throw new UnauthorizedError(check.reason ?? 'Invalid ingestion signature');
    }

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      throw new ValidationError('Body must be valid JSON');
    }

    const service = new IngestionService(new DrizzleJobRepository(getDb()));
    const result = await service.ingestCandidate(json);

    return NextResponse.json(
      { data: result },
      { status: result.action === 'created' ? 201 : 200 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
