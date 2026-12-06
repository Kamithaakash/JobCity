import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { pricingPlans } from '@/db/schema';
import { getEnv } from '@/lib/env';
import { buildMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

export function generateMetadata() {
  return buildMetadata({
    title: 'Employer Advertising & Featured Job Promotions',
    description:
      'Reach Sri Lankan job seekers with clearly labelled Featured Vacancies and Sponsored Company Profiles on JobCity.com.lk.',
    path: '/employers/advertise',
  });
}

const DEFAULT_PACKAGES = [
  {
    name: 'Featured Vacancy',
    priceText: 'Contact us for pricing',
    description:
      'Highlight your vacancy in the clearly labelled Featured section with automatic promotion start/end scheduling and view/click summary.',
  },
  {
    name: 'Sponsored Company Profile',
    priceText: 'Contact us for pricing',
    description:
      'Dedicated employer profile page showcasing your organisation, official website, and active vacancies across Sri Lanka.',
  },
  {
    name: 'Custom Recruitment Package',
    priceText: 'Contact us for pricing',
    description:
      'Multi-vacancy promotion credits tailored for high-volume Sri Lankan employers and recruitment teams.',
  },
];

export default async function EmployersAdvertisePage() {
  const env = getEnv();
  let dbPlans: Array<{
    name: string;
    priceText: string;
    description: string;
  }> = [];

  if (env.DATABASE_URL) {
    try {
      const rows = await getDb()
        .select({
          name: pricingPlans.name,
          priceLkr: pricingPlans.priceLkr,
          durationDays: pricingPlans.durationDays,
          description: pricingPlans.description,
        })
        .from(pricingPlans)
        .where(eq(pricingPlans.isActive, true))
        .orderBy(asc(pricingPlans.sortOrder))
        .limit(10);

      dbPlans = rows.map((r) => ({
        name: r.name,
        priceText: r.priceLkr
          ? `LKR ${Number(r.priceLkr).toLocaleString()}${r.durationDays ? ` / ${r.durationDays} days` : ''}`
          : 'Contact us for pricing',
        description: r.description,
      }));
    } catch {
      dbPlans = [];
    }
  }

  const plans = dbPlans.length > 0 ? dbPlans : DEFAULT_PACKAGES;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-900">
        Reach Sri Lankan Job Seekers on JobCity.com.lk
      </h1>
      <p className="mt-3 max-w-2xl text-base text-slate-600">
        Promote genuine vacancies with transparent, clearly labelled Featured placements. Organic
        search ordering is never secretly manipulated.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{plan.name}</h2>
              <p className="mt-2 text-sm font-semibold text-brand-600">{plan.priceText}</p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{plan.description}</p>
            </div>
            <a
              href={`mailto:${env.NEXT_PUBLIC_CONTACT_EMAIL}?subject=${encodeURIComponent(`Employer Enquiry: ${plan.name}`)}`}
              className="mt-6 inline-block rounded-lg bg-brand-50 px-4 py-2.5 text-center text-sm font-semibold text-brand-600 hover:bg-brand-100"
            >
              Enquire via Email
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
