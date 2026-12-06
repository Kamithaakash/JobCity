import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  numeric,
  date,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';

// --- Controlled enums (SRS §7.2) ---
export const jobStatusEnum = pgEnum('job_status', ['PENDING', 'PUBLISHED', 'REJECTED', 'EXPIRED']);
export const jobTypeEnum = pgEnum('job_type', [
  'FULL_TIME',
  'PART_TIME',
  'CONTRACT',
  'TEMPORARY',
  'INTERNSHIP',
  'VOLUNTEER',
  'OTHER',
]);
export const experienceLevelEnum = pgEnum('experience_level', [
  'ENTRY',
  'MID',
  'SENIOR',
  'LEAD',
  'EXECUTIVE',
  'INTERN',
]);
export const salaryPeriodEnum = pgEnum('salary_period', ['HOUR', 'DAY', 'WEEK', 'MONTH', 'YEAR']);
export const adminRoleEnum = pgEnum('admin_role', ['ADMIN', 'EDITOR']);
export const sourceTypeEnum = pgEnum('source_type', ['RSS', 'HTML', 'API', 'MANUAL']);
export const scrapeStatusEnum = pgEnum('scrape_status', ['RUNNING', 'SUCCESS', 'PARTIAL', 'FAILED']);
export const promotionPaymentStatusEnum = pgEnum('promotion_payment_status', [
  'UNPAID',
  'PENDING',
  'PAID',
  'REFUNDED',
  'WAIVED',
]);

// --- 1. Companies ---
export const companies = pgTable(
  'companies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 180 }).notNull(),
    website: text('website'),
    logoUrl: text('logo_url'),
    description: text('description'),
    isSponsored: boolean('is_sponsored').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('companies_slug_uidx').on(t.slug)],
);

// --- 2. Job Categories ---
export const jobCategories = pgTable(
  'job_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 100 }).notNull(),
    description: text('description'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('job_categories_slug_uidx').on(t.slug)],
);

// --- 3. Sri Lankan Districts (25 districts + 9 provinces) ---
export const districts = pgTable(
  'districts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 80 }).notNull(),
    slug: varchar('slug', { length: 80 }).notNull(),
    province: varchar('province', { length: 80 }).notNull(),
  },
  (t) => [uniqueIndex('districts_slug_uidx').on(t.slug)],
);

// --- 4. Approved Job Sources (SRS FR-SRC-01) ---
export const jobSources = pgTable(
  'job_sources',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    sourceType: sourceTypeEnum('source_type').notNull(),
    websiteUrl: text('website_url').notNull(),
    feedUrl: text('feed_url'),
    isActive: boolean('is_active').notNull().default(false),
    policyNotes: text('policy_notes').notNull().default(''),
    config: jsonb('config').$type<Record<string, unknown>>().notNull().default({}),
    lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('job_sources_slug_uidx').on(t.slug)],
);

// --- 5. Jobs (Core Vacancy Entity — SRS §7.1 & Appendix B) ---
export const jobs = pgTable(
  'jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shortId: varchar('short_id', { length: 12 }).notNull(),
    title: varchar('title', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 240 }).notNull(),
    companyId: uuid('company_id').references(() => companies.id, { onDelete: 'set null' }),
    categoryId: uuid('category_id').references(() => jobCategories.id, { onDelete: 'set null' }),
    districtId: uuid('district_id').references(() => districts.id, { onDelete: 'set null' }),
    sourceId: uuid('source_id').references(() => jobSources.id, { onDelete: 'set null' }),
    sourceName: varchar('source_name', { length: 120 }).notNull(),
    sourceUrl: text('source_url').notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    description: text('description').notNull(),
    rawContent: text('raw_content'), // Admin-only, purged after 90 days (D13)
    requirements: jsonb('requirements').$type<string[]>().notNull().default([]),
    location: varchar('location', { length: 160 }),
    district: varchar('district', { length: 80 }),
    jobType: jobTypeEnum('job_type'),
    experienceLevel: experienceLevelEnum('experience_level'),
    salaryMin: numeric('salary_min', { precision: 12, scale: 2 }),
    salaryMax: numeric('salary_max', { precision: 12, scale: 2 }),
    currency: varchar('currency', { length: 3 }),
    salaryPeriod: salaryPeriodEnum('salary_period'),
    deadline: date('deadline'), // Null if source provides none (FR-LIF-04)
    applicationUrl: text('application_url'),
    applicationEmail: varchar('application_email', { length: 255 }),
    isRemote: boolean('is_remote').notNull().default(false),
    isFeatured: boolean('is_featured').notNull().default(false),
    featuredUntil: timestamp('featured_until', { withTimezone: true }),
    status: jobStatusEnum('status').notNull().default('PENDING'),
    extractionWarnings: jsonb('extraction_warnings').$type<string[]>().notNull().default([]),
    possibleDuplicateOf: uuid('possible_duplicate_of'),
    staleFlaggedAt: timestamp('stale_flagged_at', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    expiredAt: timestamp('expired_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('jobs_short_id_uidx').on(t.shortId),
    uniqueIndex('jobs_slug_uidx').on(t.slug),
    uniqueIndex('jobs_source_url_uidx').on(t.sourceUrl),
    index('jobs_content_hash_idx').on(t.contentHash),
    index('jobs_status_published_idx').on(t.status, t.publishedAt),
    index('jobs_deadline_idx').on(t.deadline),
    index('jobs_category_idx').on(t.categoryId),
    index('jobs_district_idx').on(t.districtId),
    index('jobs_company_idx').on(t.companyId),
  ],
);

// --- 6. Scrape Runs (SRS FR-SRC-07) ---
export const scrapeRuns = pgTable(
  'scrape_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sourceId: uuid('source_id').references(() => jobSources.id, { onDelete: 'set null' }),
    sourceName: varchar('source_name', { length: 120 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    foundCount: integer('found_count').notNull().default(0),
    createdCount: integer('created_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    failedCount: integer('failed_count').notNull().default(0),
    status: scrapeStatusEnum('status').notNull().default('RUNNING'),
    errorSummary: text('error_summary'),
  },
  (t) => [index('scrape_runs_started_idx').on(t.startedAt)],
);

// --- 7. Admins Allowlist (SRS SEC-02/03) ---
export const admins = pgTable(
  'admins',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    role: adminRoleEnum('role').notNull().default('EDITOR'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('admins_email_uidx').on(t.email)],
);

// --- 8. Audit Log (SRS SEC-21, FR-ADM-07) ---
export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorEmail: varchar('actor_email', { length: 255 }).notNull(),
    action: varchar('action', { length: 80 }).notNull(),
    entityType: varchar('entity_type', { length: 60 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('audit_log_entity_idx').on(t.entityType, t.entityId)],
);

// --- 9. Transactional Outbox (Async Side Effects: Revalidate, Indexing API, Alerts) ---
export const outboxEvents = pgTable(
  'outbox_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventType: varchar('event_type', { length: 80 }).notNull(),
    aggregateId: uuid('aggregate_id').notNull(),
    idempotencyKey: varchar('idempotency_key', { length: 160 }).notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    attempts: integer('attempts').notNull().default(0),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('outbox_idempotency_uidx').on(t.idempotencyKey),
    index('outbox_unprocessed_idx').on(t.processedAt),
  ],
);

// --- 10. Slug Redirects (301/308 SEO URL stability) ---
export const slugRedirects = pgTable(
  'slug_redirects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    entityType: varchar('entity_type', { length: 40 }).notNull(),
    oldPath: varchar('old_path', { length: 280 }).notNull(),
    targetPath: varchar('target_path', { length: 280 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('slug_redirects_old_path_uidx').on(t.oldPath)],
);

// --- 11. Ad Placements (Admin toggles; env flag still gates production) ---
export const adPlacements = pgTable(
  'ad_placements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slotKey: varchar('slot_key', { length: 80 }).notNull(),
    label: varchar('label', { length: 120 }).notNull(),
    isEnabled: boolean('is_enabled').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('ad_placements_slot_key_uidx').on(t.slotKey)],
);

// --- 12. Admin-Managed Pricing Plans & Featured Promotions (Stage 2a) ---
export const pricingPlans = pgTable(
  'pricing_plans',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description').notNull(),
    priceLkr: numeric('price_lkr', { precision: 12, scale: 2 }), // Null -> "Contact us"
    durationDays: integer('duration_days'),
    features: jsonb('features').$type<string[]>().notNull().default([]),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('pricing_plans_slug_uidx').on(t.slug)],
);

export const promotions = pgTable(
  'promotions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    planId: uuid('plan_id').references(() => pricingPlans.id, { onDelete: 'set null' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    paymentStatus: promotionPaymentStatusEnum('payment_status').notNull().default('UNPAID'),
    approvedBy: varchar('approved_by', { length: 255 }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('promotions_active_window_idx').on(t.endsAt, t.paymentStatus)],
);

// --- 13. First-Party Job Metrics (Daily Aggregates, Zero PII) ---
export const jobMetricsDaily = pgTable(
  'job_metrics_daily',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    metricDate: date('metric_date').notNull(),
    views: integer('views').notNull().default(0),
    applyClicks: integer('apply_clicks').notNull().default(0),
    shares: integer('shares').notNull().default(0),
  },
  (t) => [uniqueIndex('job_metrics_daily_uidx').on(t.jobId, t.metricDate)],
);
