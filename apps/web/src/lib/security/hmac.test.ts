import { describe, it, expect } from 'vitest';
import { computeHmacSignature, verifyHmacRequest } from './hmac';

const SECRET = 'a'.repeat(64);

describe('SEC-04 Ingestion HMAC verification (SRS Acceptance #6 & #7)', () => {
  it('accepts a validly signed request within the timestamp window', async () => {
    const now = 1_765_000_000;
    const body = JSON.stringify({ title: 'QA Engineer' });
    const sig = await computeHmacSignature(SECRET, String(now), body);

    const result = await verifyHmacRequest({
      secret: SECRET,
      signatureHeader: `sha256=${sig}`,
      timestampHeader: String(now),
      rawBody: body,
      nowSeconds: now + 30,
    });
    expect(result.ok).toBe(true);
  });

  it('rejects an invalid signature or tampered body', async () => {
    const now = 1_765_000_000;
    const sig = await computeHmacSignature(SECRET, String(now), '{"title":"QA"}');

    const result = await verifyHmacRequest({
      secret: SECRET,
      signatureHeader: `sha256=${sig}`,
      timestampHeader: String(now),
      rawBody: '{"title":"Tampered"}',
      nowSeconds: now,
    });
    expect(result.ok).toBe(false);
  });

  it('rejects expired timestamps outside ±5 min replay window', async () => {
    const now = 1_765_000_000;
    const oldTs = now - 600;
    const body = '{"title":"QA"}';
    const sig = await computeHmacSignature(SECRET, String(oldTs), body);

    const result = await verifyHmacRequest({
      secret: SECRET,
      signatureHeader: `sha256=${sig}`,
      timestampHeader: String(oldTs),
      rawBody: body,
      nowSeconds: now,
    });
    expect(result.ok).toBe(false);
  });
});
