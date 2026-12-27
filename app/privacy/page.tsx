import { PublicLayout } from '../../src/components/PublicLayout';
import { LegalPage } from '../../src/views/LegalPage';

export default function Page() {
  return (
    <PublicLayout>
      <LegalPage type="privacy" />
    </PublicLayout>
  );
}
