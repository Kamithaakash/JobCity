import { getEnv } from '@/lib/env';
import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'Contact Us',
    description:
      'Contact the JobCity.com.lk team for vacancy corrections, employer advertising enquiries, or source removal requests.',
    path: '/contact',
  });
}

export default function ContactPage() {
  const { NEXT_PUBLIC_CONTACT_EMAIL } = getEnv();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Contact Us</h1>
      <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
        <p>
          Have a question, want to report an expired or inaccurate listing, or interested in
          promoting your organisation&apos;s vacancies on JobCity.com.lk?
        </p>
        <p>
          <strong>General &amp; Support Email:</strong>{' '}
          <a href={`mailto:${NEXT_PUBLIC_CONTACT_EMAIL}`} className="text-brand-600 underline">
            {NEXT_PUBLIC_CONTACT_EMAIL}
          </a>
        </p>
        <p className="text-xs text-slate-500">
          Please note: JobCity.com.lk is a job discovery platform and does not accept candidate CVs
          via email. Always apply directly through the employer&apos;s official link on each vacancy
          page.
        </p>
      </div>
    </div>
  );
}
