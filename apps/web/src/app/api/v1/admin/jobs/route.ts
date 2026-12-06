import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { JOB_STATUSES } from '@/domain/job';
import { ValidationError } from '@/domain/errors';
import { requireAdmin } from '@/lib/security/cf-access';
import { AdminRepository } from '@/repositories/admin-repository';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { toErrorResponse } from '@/lib/http/error-response';

const querySchema = z.object({
  status: z.enum(JOB_STATUSES).default('PENDING'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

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
