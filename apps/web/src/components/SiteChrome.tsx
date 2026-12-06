import Link from 'next/link';

const NAV_LINKS = [
  { href: '/jobs', label: 'All Jobs' },
  { href: '/government-jobs', label: 'Government' },
  { href: '/private-jobs', label: 'Private' },
  { href: '/it-jobs', label: 'IT Jobs' },
  { href: '/internships', label: 'Internships' },
  { href: '/career-advice', label: 'Career Advice' },
  { href: '/employers/advertise', label: 'For Employers' },
];

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight text-brand-600">
          JobCity.com.lk
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 transition hover:text-brand-600"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/jobs"
          className="rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 md:hidden"
        >
          Browse Jobs
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold text-slate-900">
          JobCity.com.lk — Sri Lankan Job Discovery Platform
        </p>
        <nav aria-label="Footer navigation" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
          <Link href="/about" className="hover:text-brand-600">About Us</Link>
          <Link href="/contact" className="hover:text-brand-600">Contact Us</Link>
          <Link href="/privacy-policy" className="hover:text-brand-600">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-brand-600">Terms &amp; Conditions</Link>
          <Link href="/disclaimer" className="hover:text-brand-600">Disclaimer</Link>
          <Link href="/employers/advertise" className="hover:text-brand-600">Employers Advertise</Link>
          <Link href="/sitemap.xml" className="hover:text-brand-600">Sitemap</Link>
        </nav>
        <p className="mt-3 text-xs text-slate-400">
          Vacancies are collected from permitted public sources and reviewed before publication.
          JobCity.com.lk never charges job seekers to browse or apply for vacancies.
        </p>
      </div>
    </footer>
  );
}
