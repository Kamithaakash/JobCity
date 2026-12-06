const encoder = new TextEncoder();

function hexFromBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (const b of bytes) {
    out += b.toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Constant-time string comparison (Cloudflare Workers compatible, no Node crypto needed).
 */
export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Signs `<timestamp>.<body>` with HMAC-SHA256 using Web Crypto API (SRS SEC-04).
 */
export async function computeHmacSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${rawBody}`));
  return hexFromBuffer(sig);
}

export interface HmacVerificationResult {
  ok: boolean;
  reason?: string;
}

const DEFAULT_MAX_SKEW_SECONDS = 300; // ±5 minutes replay window

export async function verifyHmacRequest(params: {
  secret: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  rawBody: string;
  nowSeconds?: number;
  maxSkewSeconds?: number;
}): Promise<HmacVerificationResult> {
  const {
    secret,
    signatureHeader,
    timestampHeader,
    rawBody,
    nowSeconds = Math.floor(Date.now() / 1000),
    maxSkewSeconds = DEFAULT_MAX_SKEW_SECONDS,
  } = params;

  if (!signatureHeader || !timestampHeader) {
    return { ok: false, reason: 'Missing signature or timestamp header' };
  }

  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts) || Math.abs(nowSeconds - ts) > maxSkewSeconds) {
    return { ok: false, reason: 'Timestamp expired or invalid' };
  }

  const expected = await computeHmacSignature(secret, timestampHeader, rawBody);
  const provided = signatureHeader.toLowerCase().replace(/^sha256=/, '');

  if (!timingSafeEqualHex(expected, provided)) {
    return { ok: false, reason: 'Invalid HMAC signature' };
  }
  return { ok: true };
}
