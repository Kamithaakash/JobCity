import { and, eq } from 'drizzle-orm';
import type { AppDb } from '@/db/client';
import { admins } from '@/db/schema';
import type { AdminLookup } from '@/lib/security/cf-access';
import type { AdminRole } from '@/domain/job';

export class AdminRepository implements AdminLookup {
  constructor(private readonly db: AppDb) {}

  async findActiveByEmail(email: string): Promise<{ email: string; role: AdminRole } | null> {
    const rows = await this.db
      .select({ email: admins.email, role: admins.role })
      .from(admins)
      .where(and(eq(admins.email, email.toLowerCase()), eq(admins.isActive, true)))
      .limit(1);

    const row = rows[0];
    return row ? { email: row.email, role: row.role } : null;
  }
}
