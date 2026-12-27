'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { usePageSeo } from '../lib/seo';

export function NotFoundPage() {
  usePageSeo({
    title: 'Page Not Found — Simplify.dev',
    description: 'The requested page could not be found.',
  });

  return (
    <div className="mx-auto max-w-2xl px-5 py-28 text-center sm:px-8">
      <p className="font-mono text-sm" style={{ color: 'var(--accent-text)' }}>
        404
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
        Page not found
      </h1>
      <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Return Home
      </Link>
    </div>
  );
}
