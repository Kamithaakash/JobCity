import { buildMetadata } from '@/lib/seo/metadata';
import { CategoryHubPage } from '@/components/CategoryHubPage';

export const revalidate = 120;

export function generateMetadata() {
  return buildMetadata({
    title: 'Internships & Graduate Trainee Vacancies in Sri Lanka',
    description:
      'Find university internships, industrial training, and graduate trainee opportunities in Sri Lanka on JobCity.com.lk.',
    path: '/internships',
  });
}

export default function InternshipsPage() {
  return (
    <CategoryHubPage
      slug="internships"
      heading="Internships in Sri Lanka"
      intro="University internships, industrial placement programmes, and entry-level graduate trainee opportunities across Sri Lanka."
    />
  );
}
