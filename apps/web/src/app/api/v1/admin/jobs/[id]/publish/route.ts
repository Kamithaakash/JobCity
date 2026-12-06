import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { requireAdmin } from '@/lib/security/cf-access';
import { AdminRepository } from '@/repositories/admin-repository';
import { DrizzleJobRepository } from '@/repositories/job-repository';
import { NextCacheInvalidationAdapter } from '@/adapters/cache-adapter';
import { JobLifecycleService } from '@/services/job-lifecycle-service';
import { toErrorResponse } from '@/lib/http/error-response';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const db = getDb();
    const admin = await requireAdmin(request, new AdminRepository(db), 'ADMIN');
    const { id } = await context.params;

    const service = new JobLifecycleService(
      new DrizzleJobRepository(db),
      new NextCacheInvalidationAdapter(),
    );
    const updated = await service.publish(id, admin.email);

    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
