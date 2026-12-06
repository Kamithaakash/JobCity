import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'About Us',
    description:
      'Learn how JobCity.com.lk helps Sri Lankan job seekers discover verified government, private-sector, IT, and internship vacancies.',
    path: '/about',
  });
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">About JobCity.com.lk</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          <strong>JobCity.com.lk</strong> is a Sri Lankan job discovery platform built to help job
          seekers find genuine government, private-sector, IT, and internship vacancies in one clean,
          searchable place.
        </p>
        <p>
          We collect public vacancy announcements only from permitted sources, structure key facts
          such as location, category, and application deadline, and require human editorial review
          before any vacancy is published. Every listing clearly attributes its original source and
          links visitors directly to the employer&apos;s official application channel.
        </p>
        <p>
          Job discovery on JobCity.com.lk is completely free for job seekers. We never charge
          candidates to browse vacancies or apply for jobs.
        </p>
      </div>
    </div>
  );
}
