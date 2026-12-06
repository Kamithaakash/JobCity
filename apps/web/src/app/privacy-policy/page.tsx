import { getEnv } from '@/lib/env';
import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'Privacy Policy',
    description:
      'Read how JobCity.com.lk handles cookies, analytics, advertising consent, and data protection under Sri Lankan PDPA and GDPR.',
    path: '/privacy-policy',
  });
}

export default function PrivacyPolicyPage() {
  const { NEXT_PUBLIC_CONTACT_EMAIL } = getEnv();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: 06 December 2026</p>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-base font-semibold text-slate-900">1. Data Minimization</h2>
          <p className="mt-1">
            JobCity.com.lk lets visitors browse and search job vacancies without creating an account
            or uploading a CV. We collect only the minimum technical data needed to operate the
            platform securely.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">2. Cookies, Analytics &amp; Advertising</h2>
          <p className="mt-1">
            We use essential cookies to store your privacy preferences. Where you grant consent, we
            may use privacy-conscious analytics (Google Analytics 4) and third-party advertising
            (Google AdSense). Third-party vendors, including Google, use cookies to serve ads based
            on prior visits. You may manage or withdraw consent at any time or visit Google&apos;s
            Ads Settings.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">3. External Links</h2>
          <p className="mt-1">
            Application links direct you to third-party employer websites. We are not responsible
            for the privacy practices of external sites.
          </p>
        </section>
        <section>
          <h2 className="text-base font-semibold text-slate-900">4. Contact &amp; Data Protection</h2>
          <p className="mt-1">
            For privacy questions or requests under Sri Lanka&apos;s Personal Data Protection Act
            No. 9 of 2022 or applicable EU/UK data protection laws, contact{' '}
            <a href={`mailto:${NEXT_PUBLIC_CONTACT_EMAIL}`} className="text-brand-600 underline">
              {NEXT_PUBLIC_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
