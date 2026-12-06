import { buildMetadata } from '@/lib/seo/metadata';
import { CategoryHubPage } from '@/components/CategoryHubPage';

export const revalidate = 120;

export function generateMetadata() {
  return buildMetadata({
    title: 'IT & Software Job Vacancies in Sri Lanka',
    description:
      'Discover software engineering, QA, DevOps, cloud, and data science jobs in Colombo and across Sri Lanka on JobCity.com.lk.',
    path: '/it-jobs',
  });
}

export default function ItJobsPage() {
  return (
    <CategoryHubPage
      slug="it-jobs"
      heading="IT & Software Jobs in Sri Lanka"
      intro="Software engineering, quality assurance, DevOps, UI/UX, cybersecurity, and data roles from Sri Lankan technology employers."
    />
  );
}
