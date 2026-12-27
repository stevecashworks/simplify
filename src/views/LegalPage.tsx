'use client';

import { RichTextView } from '../components/RichTextView';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSeo } from '../lib/seo';

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  const { settings } = useSiteData();
  const title = type === 'privacy' ? 'Privacy Policy' : 'Terms of Service';
  const content = type === 'privacy' ? settings?.privacyPolicy : settings?.termsOfService;

  usePageSeo({
    title: `${title} — ${settings?.brandName || 'Simplify.dev'}`,
    description: `${title} for ${settings?.brandName || 'Simplify.dev'}.`,
  });

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
      <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
        Legal
      </p>
      <h1
        className="mt-3 font-display text-4xl font-bold tracking-tight"
        style={{ color: 'var(--text-primary)' }}
      >
        {title}
      </h1>
      <div
        className="mt-8 border-t pt-8"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <RichTextView
          content={content || 'Policy details can be updated in Website Settings inside the admin dashboard.'}
        />
      </div>
    </div>
  );
}
