import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.ts';

const SRI_LANKA_DISTRICTS: Array<{ name: string; slug: string; province: string }> = [
  { name: 'Colombo', slug: 'colombo', province: 'Western' },
  { name: 'Gampaha', slug: 'gampaha', province: 'Western' },
  { name: 'Kalutara', slug: 'kalutara', province: 'Western' },
  { name: 'Kandy', slug: 'kandy', province: 'Central' },
  { name: 'Matale', slug: 'matale', province: 'Central' },
  { name: 'Nuwara Eliya', slug: 'nuwara-eliya', province: 'Central' },
  { name: 'Galle', slug: 'galle', province: 'Southern' },
  { name: 'Matara', slug: 'matara', province: 'Southern' },
  { name: 'Hambantota', slug: 'hambantota', province: 'Southern' },
  { name: 'Jaffna', slug: 'jaffna', province: 'Northern' },
  { name: 'Kilinochchi', slug: 'kilinochchi', province: 'Northern' },
  { name: 'Mannar', slug: 'mannar', province: 'Northern' },
  { name: 'Mullaitivu', slug: 'mullaitivu', province: 'Northern' },
  { name: 'Vavuniya', slug: 'vavuniya', province: 'Northern' },
  { name: 'Batticaloa', slug: 'batticaloa', province: 'Eastern' },
  { name: 'Ampara', slug: 'ampara', province: 'Eastern' },
  { name: 'Trincomalee', slug: 'trincomalee', province: 'Eastern' },
  { name: 'Kurunegala', slug: 'kurunegala', province: 'North Western' },
  { name: 'Puttalam', slug: 'puttalam', province: 'North Western' },
  { name: 'Anuradhapura', slug: 'anuradhapura', province: 'North Central' },
  { name: 'Polonnaruwa', slug: 'polonnaruwa', province: 'North Central' },
  { name: 'Badulla', slug: 'badulla', province: 'Uva' },
  { name: 'Monaragala', slug: 'monaragala', province: 'Uva' },
  { name: 'Ratnapura', slug: 'ratnapura', province: 'Sabaragamuwa' },
  { name: 'Kegalle', slug: 'kegalle', province: 'Sabaragamuwa' },
];

const INITIAL_CATEGORIES: Array<{ name: string; slug: string; description: string }> = [
  { name: 'Government Jobs', slug: 'government-jobs', description: 'Public-sector and government vacancies across Sri Lanka.' },
  { name: 'Private Sector', slug: 'private-jobs', description: 'Private-sector corporate and SME vacancies in Sri Lanka.' },
  { name: 'IT & Software', slug: 'it-jobs', description: 'Software engineering, DevOps, QA, data, and technology roles.' },
  { name: 'Internships', slug: 'internships', description: 'University internships and graduate trainee programmes.' },
  { name: 'Banking & Finance', slug: 'banking-finance', description: 'Accounting, auditing, banking, and financial services roles.' },
  { name: 'Engineering', slug: 'engineering', description: 'Civil, electrical, mechanical, and industrial engineering jobs.' },
  { name: 'Sales & Marketing', slug: 'sales-marketing', description: 'Digital marketing, business development, and sales roles.' },
  { name: 'Healthcare', slug: 'healthcare', description: 'Medical, nursing, pharmacy, and allied health vacancies.' },
  { name: 'Education', slug: 'education', description: 'Teaching, lecturing, and academic administration roles.' },
  { name: 'Hospitality & Tourism', slug: 'hospitality-tourism', description: 'Hotel, travel, culinary, and tourism careers in Sri Lanka.' },
];

const INITIAL_AD_PLACEMENTS: Array<{ slotKey: string; label: string }> = [
  { slotKey: 'home_mid', label: 'Homepage — Between Featured & Latest Sections' },
  { slotKey: 'list_sidebar', label: 'Job Listing — Desktop Sidebar' },
  { slotKey: 'list_inline', label: 'Job Listing — Inline After 6th Card' },
  { slotKey: 'job_bottom', label: 'Job Detail — Below Related Jobs' },
  { slotKey: 'article_incontent', label: 'Career Advice — In-Content' },
];

async function seed() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('DATABASE_URL is not set. Add it to apps/web/.env.local before running seed.');
  }

  const sql = neon(dbUrl);
  const db = drizzle(sql, { schema });

  await db.insert(schema.districts).values(SRI_LANKA_DISTRICTS).onConflictDoNothing();
  await db.insert(schema.jobCategories).values(INITIAL_CATEGORIES).onConflictDoNothing();
  await db
    .insert(schema.adPlacements)
    .values(INITIAL_AD_PLACEMENTS.map((p) => ({ ...p, isEnabled: false })))
    .onConflictDoNothing();

  const adminEmail = process.env.DEV_ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail) {
    await db
      .insert(schema.admins)
      .values({ email: adminEmail, role: 'ADMIN', isActive: true })
      .onConflictDoNothing();
  }

  console.log('Seed completed: 25 Sri Lankan districts, 10 job categories, 5 disabled ad placements.');
}

seed().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
