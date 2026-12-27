'use client';

import { Layers } from 'lucide-react';
import { useState } from 'react';

interface SmartImageProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
}

export function SmartImage({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  loading = 'lazy',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackTitle || 'Project visual placeholder'}
        className={`flex flex-col items-center justify-center gap-3 p-6 text-center ${className}`}
        style={{
          background:
            'radial-gradient(circle at 25% 20%, var(--accent-soft), transparent 60%), var(--bg-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <Layers className="h-8 w-8 opacity-60" strokeWidth={1.5} aria-hidden="true" />
        {fallbackTitle && (
          <span
            className="max-w-xs text-sm font-medium leading-snug"
            style={{ color: 'var(--text-secondary)' }}
          >
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden ${className}`} style={{ backgroundColor: 'var(--bg-subtle)' }}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
