import { buildMetadata } from '@/lib/seo/metadata';
import { CategoryHubPage } from '@/components/CategoryHubPage';

export const revalidate = 120;

export function generateMetadata() {
  return buildMetadata({
    title: 'Government Job Vacancies in Sri Lanka',
    description:
      'Browse the latest Sri Lankan government and public-sector job vacancies with official source links and deadlines on JobCity.com.lk.',
    path: '/government-jobs',
  });
}

export default function GovernmentJobsPage() {
  return (
    <CategoryHubPage
      slug="government-jobs"
      heading="Government Jobs in Sri Lanka"
      intro="Verified Sri Lankan public-sector, ministry, provincial council, and state-owned enterprise job announcements with direct links to official application sources."
    />
  );
}
