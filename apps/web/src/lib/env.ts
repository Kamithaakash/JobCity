import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  NEXT_PUBLIC_SITE_URL: z.string().url().default('https://jobcity.com.lk'),
  NEXT_PUBLIC_SITE_NAME: z.string().min(1).default('JobCity.com.lk'),
  NEXT_PUBLIC_CONTACT_EMAIL: z.string().email().default('contact@jobcity.com.lk'),
  DATABASE_URL: z.string().min(1).optional(),
  CF_ACCESS_TEAM_DOMAIN: z.string().url().optional(),
  CF_ACCESS_AUD: z.string().min(1).optional(),
  DEV_ADMIN_EMAIL: z.string().email().optional(),
  INGESTION_HMAC_SECRET: z.string().min(32).optional(),
  CRON_HMAC_SECRET: z.string().min(32).optional(),
  GOOGLE_SITE_VERIFICATION: z.string().optional(),
  NEXT_PUBLIC_GA_MEASUREMENT_ID: z.string().optional(),
  NEXT_PUBLIC_ADSENSE_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  NEXT_PUBLIC_ADSENSE_CLIENT_ID: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  if (source === process.env && cachedEnv) {
    return cachedEnv;
  }
  const parsed = envSchema.parse(source);
  if (source === process.env) {
    cachedEnv = parsed;
  }
  return parsed;
}

export function resetEnvCacheForTests(): void {
  cachedEnv = null;
}
