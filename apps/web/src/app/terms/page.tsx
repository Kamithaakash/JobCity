import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'Terms and Conditions',
    description: 'Terms and conditions governing the use of JobCity.com.lk.',
    path: '/terms',
  });
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Terms &amp; Conditions</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: 06 December 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          By accessing JobCity.com.lk, you agree to use the website lawfully and responsibly.
          Vacancy summaries are provided for informational purposes only; always verify final terms,
          deadlines, and eligibility directly on the employer&apos;s official announcement.
        </p>
        <p>
          Automated scraping, abuse of search endpoints, or unauthorised access attempts against
          administrative routes are strictly prohibited.
        </p>
      </div>
    </div>
  );
}
