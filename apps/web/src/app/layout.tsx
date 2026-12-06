import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { getEnv } from '@/lib/env';
import { SiteFooter, SiteHeader } from '@/components/SiteChrome';
import { ConsentBanner } from '@/components/ConsentBanner';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export function generateMetadata(): Metadata {
  const env = getEnv();
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: {
      default: 'Latest Job Vacancies in Sri Lanka | JobCity.com.lk',
      template: '%s | JobCity.com.lk',
    },
    description:
      'Discover the latest government, private-sector, IT, and internship job opportunities across Sri Lanka. Search genuine job vacancies on JobCity.com.lk.',
    openGraph: {
      siteName: env.NEXT_PUBLIC_SITE_NAME,
      locale: 'en_LK',
      type: 'website',
    },
    ...(env.GOOGLE_SITE_VERIFICATION
      ? { verification: { google: env.GOOGLE_SITE_VERIFICATION } }
      : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <ConsentBanner />
      </body>
    </html>
  );
}
