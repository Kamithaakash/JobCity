import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { publicJobsQuerySchema } from '@/domain/job';
import { ValidationError } from '@/domain/errors';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { toErrorResponse } from '@/lib/http/error-response';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const raw = Object.fromEntries(url.searchParams.entries());
    const parsed = publicJobsQuerySchema.safeParse(raw);
    if (!parsed.success) {
      throw new ValidationError('Invalid search or pagination parameters');
    }

    const repo = new DrizzleJobRepository(getDb());
    const result = await repo.listPublished(parsed.data);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
