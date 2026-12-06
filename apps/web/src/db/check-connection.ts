import { neon } from '@neondatabase/serverless';

async function check() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('DATABASE_URL is not set in apps/web/.env.local');
    process.exit(1);
  }
  const sql = neon(dbUrl);
  const rows = await sql`SELECT current_database() AS db, version() AS version`;
  const row = rows[0] as { db?: string; version?: string } | undefined;
  const tables = await sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
  const counts = await sql`
    SELECT
      (SELECT count(*)::int FROM districts) AS districts,
      (SELECT count(*)::int FROM job_categories) AS categories,
      (SELECT count(*)::int FROM ad_placements) AS ad_placements,
      (SELECT count(*)::int FROM jobs) AS jobs
  `;
  console.log('Connected to Neon PostgreSQL:', {
    database: row?.db ?? 'unknown',
    engine: (row?.version ?? '').split(' ').slice(0, 2).join(' '),
    tableCount: tables.length,
    tables: tables.map((t) => (t as { tablename: string }).tablename),
    seededCounts: counts[0],
  });
}

check().catch((err) => {
  console.error('Connection failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
