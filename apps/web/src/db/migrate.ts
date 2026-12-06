import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { migrate } from 'drizzle-orm/neon-http/migrator';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runMigrations() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not set in apps/web/.env.local');
  }
  const sql = neon(dbUrl);
  const db = drizzle(sql);
  const migrationsFolder = path.resolve(__dirname, '../../drizzle');
  await migrate(db, { migrationsFolder });
  console.log('Drizzle migrations applied successfully.');
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
