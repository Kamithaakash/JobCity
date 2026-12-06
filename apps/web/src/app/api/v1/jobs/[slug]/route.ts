import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { NotFoundError } from '@/domain/errors';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { toErrorResponse } from '@/lib/http/error-response';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const repo = new DrizzleJobRepository(getDb());
    const job = await repo.findPublicBySlug(slug);
    if (!job) {
      throw new NotFoundError('Job not found');
    }

    return NextResponse.json(
      { data: job },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
        },
      },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
