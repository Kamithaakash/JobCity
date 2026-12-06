import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import { getEnv } from '@/lib/env';

export type AppDb = NeonHttpDatabase<typeof schema>;

let cachedDb: AppDb | null = null;

/**
 * Scoped Singleton Neon HTTP client (serverless-safe on Cloudflare Workers).
 * Uses HTTP fetch per query — no long-lived TCP sockets to leak across isolates.
 */
export function getDb(): AppDb {
  if (cachedDb) return cachedDb;
  const { DATABASE_URL } = getEnv();
  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
  }
  const sql = neon(DATABASE_URL);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}
