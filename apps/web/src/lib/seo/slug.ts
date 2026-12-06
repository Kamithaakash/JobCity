/**
 * Unicode-safe slug builder for JobCity.com.lk (FR-PUB-06, technical-seo skill).
 * Always appends a stable shortId so job URLs never collide even with identical titles.
 */
export function slugify(input: string, maxLength = 70): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');

  return normalized || 'vacancy';
}

export function buildJobSlug(params: {
  title: string;
  location?: string | null;
  shortId: string;
}): string {
  const parts = [slugify(params.title, 60)];
  if (params.location) {
    const loc = slugify(params.location, 25);
    if (loc && loc !== 'vacancy') parts.push(loc);
  }
  parts.push(params.shortId.toLowerCase());
  return parts.join('-');
}

export function generateShortId(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let hex = '';
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, '0');
  }
  return hex; // 10-char lowercase hex
}
