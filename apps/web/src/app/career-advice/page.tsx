import { buildMetadata } from '@/lib/seo/metadata';

export function generateMetadata() {
  return buildMetadata({
    title: 'Career Advice & Job Search Guides for Sri Lanka',
    description:
      'Practical Sri Lankan CV writing guides, interview preparation tips, government recruitment explainers, and IT career paths on JobCity.com.lk.',
    path: '/career-advice',
  });
}

const GUIDE_TOPICS = [
  {
    title: 'How to Write a Clear Sri Lankan CV (No Fluff)',
    category: 'CV Writing',
    summary:
      'Structure your education, project results, and referees cleanly for Sri Lankan corporate and IT recruiters.',
  },
  {
    title: 'Understanding Sri Lankan Government Gazette Recruitment',
    category: 'Government Careers',
    summary:
      'How to read official gazette notices, verify application closing dates, and avoid unofficial intermediaries.',
  },
  {
    title: 'Preparing for Technical Interviews in Colombo IT Companies',
    category: 'IT Career Paths',
    summary:
      'Practical guidance on system design, coding fundamentals, and portfolio presentation for Sri Lankan software roles.',
  },
];

export default function CareerAdvicePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Career Advice &amp; Guides</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Human-reviewed career guidance tailored for Sri Lankan graduates, professionals, and
        public-sector applicants.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {GUIDE_TOPICS.map((g) => (
          <article key={g.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-600">
              {g.category}
            </span>
            <h2 className="mt-3 text-lg font-semibold text-slate-900">{g.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{g.summary}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
