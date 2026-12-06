import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'Disclaimer',
    description:
      'Important disclaimer regarding third-party job vacancies, employer verification, and recruitment fraud prevention on JobCity.com.lk.',
    path: '/disclaimer',
  });
}

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Disclaimer</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          JobCity.com.lk aggregates and summarises job opportunities from permitted public sources
          and employer submissions. While our administrators review listings before publication,
          JobCity.com.lk is not the hiring employer and cannot guarantee the availability or outcome
          of any third-party vacancy.
        </p>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <strong>Recruitment Safety Warning:</strong> JobCity.com.lk never charges job seekers any
          fee. Never pay money to apply for a job or share banking/OTP credentials with unverified
          individuals.
        </p>
      </div>
    </div>
  );
}
