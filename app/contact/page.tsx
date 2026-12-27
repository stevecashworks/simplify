import { Suspense } from 'react';
import { PublicLayout } from '../../src/components/PublicLayout';
import { ContactPage } from '../../src/views/ContactPage';

export default function Page() {
  return (
    <PublicLayout>
      <Suspense fallback={null}>
        <ContactPage />
      </Suspense>
    </PublicLayout>
  );
}
