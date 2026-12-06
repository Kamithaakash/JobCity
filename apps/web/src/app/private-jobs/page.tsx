import { buildMetadata } from '@/lib/seo/metadata';
import { CategoryHubPage } from '@/components/CategoryHubPage';

export const revalidate = 120;

export function generateMetadata() {
  return buildMetadata({
    title: 'Private Sector Job Vacancies in Sri Lanka',
    description:
      'Find the latest private-sector corporate and SME job opportunities across Sri Lanka on JobCity.com.lk.',
    path: '/private-jobs',
  });
}

export default function PrivateJobsPage() {
  return (
    <CategoryHubPage
      slug="private-jobs"
      heading="Private Sector Jobs in Sri Lanka"
      intro="Current private-sector vacancies across banking, engineering, finance, logistics, marketing, and corporate teams in Sri Lanka."
    />
  );
}
