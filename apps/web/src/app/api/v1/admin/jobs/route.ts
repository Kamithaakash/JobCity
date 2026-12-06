import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { JOB_STATUSES, JOB_TYPES } from '@/domain/job';
import { ValidationError } from '@/domain/errors';
import { requireAdmin } from '@/lib/security/cf-access';
import { AdminRepository } from '@/repositories/admin-repository';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { NextCacheInvalidationAdapter } from '@/adapters/cache-adapter';
import { JobLifecycleService } from '@/services/job-lifecycle-service';
import { toErrorResponse } from '@/lib/http/error-response';

const querySchema = z.object({
  status: z.enum(JOB_STATUSES).default('PENDING'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const safeHttpUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://') || u.startsWith('http://'), 'Only http/https URLs allowed');

const createManualJobSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    companyName: z.string().trim().max(160).nullable().optional(),
    location: z.string().trim().max(160).nullable().optional(),
    district: z.string().trim().max(80).nullable().optional(),
    jobType: z.enum(JOB_TYPES).nullable().optional(),
    description: z.string().trim().min(10).max(15000),
    deadline: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable()
      .optional(),
    applicationUrl: safeHttpUrl.nullable().optional(),
    sourceName: z.string().trim().min(1).max(120),
    sourceUrl: safeHttpUrl,
    publishNow: z.boolean().default(false),
  })
  .strict();

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function GET(request: Request) {
  try {
    const db = getDb();
    await requireAdmin(request, new AdminRepository(db), 'EDITOR');

    const url = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      throw new ValidationError('Invalid admin jobs query');
    }

    const repo = new DrizzleJobRepository(db);
    const items = await repo.listByStatus(parsed.data.status, parsed.data.page, parsed.data.limit);

    return NextResponse.json(
      { items, page: parsed.data.page, limit: parsed.data.limit },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}

/**
 * Manual vacancy creation by authorized admin/editor (SRS FR-ADM-03).
 */
export async function POST(request: Request) {
  try {
    const db = getDb();
    const raw = await request.json();
    const parsed = createManualJobSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
    }

    const requiredRole = parsed.data.publishNow ? 'ADMIN' : 'EDITOR';
    const principal = await requireAdmin(request, new AdminRepository(db), requiredRole);

    const contentHash = await sha256Hex(`${parsed.data.title} ${parsed.data.description}`.toLowerCase());
    const repo = new DrizzleJobRepository(db);

    const created = await repo.createPendingFromIngest({
      title: parsed.data.title,
      company_name: parsed.data.companyName ?? null,
      category_slug: null,
      location: parsed.data.location ?? null,
      district: parsed.data.district ?? null,
      job_type: parsed.data.jobType ?? null,
      experience_level: null,
      description: parsed.data.description,
      raw_content: null,
      requirements: [],
      salary_min: null,
      salary_max: null,
      currency: null,
      salary_period: null,
      deadline: parsed.data.deadline ?? null,
      application_url: parsed.data.applicationUrl ?? null,
      application_email: null,
      source_url: parsed.data.sourceUrl,
      source_name: parsed.data.sourceName,
      content_hash: contentHash,
      extraction_warnings: [],
      is_remote: false,
    });

    if (parsed.data.publishNow) {
      const lifecycle = new JobLifecycleService(repo, new NextCacheInvalidationAdapter());
      await lifecycle.publish(created.id, principal.email);
    }

    return NextResponse.json(
      { data: { ...created, status: parsed.data.publishNow ? 'PUBLISHED' : 'PENDING' } },
      { status: 201 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
