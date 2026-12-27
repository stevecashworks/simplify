'use client';

import { Code2, Database, Layers, LayoutTemplate } from 'lucide-react';

export function HeroVisual({
  style = 'architecture',
}: {
  style?: 'architecture' | 'grid' | 'minimal';
}) {
  if (style === 'minimal') {
    return (
      <div
        className="relative flex h-full min-h-[260px] w-full items-center justify-center rounded-xl border p-8"
        style={{
          borderColor: 'var(--border-subtle)',
          background:
            'radial-gradient(circle at 30% 25%, var(--accent-soft), transparent 65%), var(--bg-surface)',
        }}
        aria-hidden="true"
      >
        <div className="grid w-full max-w-xs grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-square rounded-lg border"
              style={{
                borderColor: idx === 4 ? 'var(--accent)' : 'var(--border-subtle)',
                backgroundColor: idx === 4 ? 'var(--accent-soft)' : 'var(--bg-canvas)',
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (style === 'grid') {
    return (
      <div
        className="relative flex h-full min-h-[300px] w-full flex-col justify-between rounded-xl border p-6 studio-grid-bg"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
        aria-hidden="true"
      >
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: 'Interface Layer', detail: 'Responsive UI & accessibility', icon: LayoutTemplate },
            { label: 'Application API', detail: 'Structured endpoints & auth', icon: Code2 },
            { label: 'Data Architecture', detail: 'Reliable schemas & validation', icon: Database },
            { label: 'Product Systems', detail: 'Dashboards & workflows', icon: Layers },
          ].map((block) => {
            const Icon = block.icon;
            return (
              <div
                key={block.label}
                className="rounded-lg border p-4"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <Icon className="h-4 w-4" style={{ color: 'var(--accent-text)' }} />
                <div
                  className="mt-3 text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {block.label}
                </div>
                <div className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {block.detail}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Default: refined architectural product wireframe composition
  return (
    <div
      className="relative flex h-full min-h-[320px] w-full flex-col justify-between overflow-hidden rounded-xl border p-6 sm:p-7"
      style={{
        borderColor: 'var(--border-subtle)',
        background:
          'radial-gradient(circle at 80% 10%, var(--accent-soft), transparent 55%), var(--bg-surface)',
      }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
          <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--border-strong)' }} />
        </div>
        <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
          product-architecture
        </span>
      </div>

      <div className="my-6 space-y-4">
        <div
          className="rounded-lg border p-4"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Client Interface
            </span>
            <span className="font-mono text-[11px]" style={{ color: 'var(--accent-text)' }}>
              Web · Mobile
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="h-2 rounded" style={{ backgroundColor: 'var(--accent)', opacity: 0.85 }} />
            <div className="h-2 rounded" style={{ backgroundColor: 'var(--border-strong)' }} />
            <div className="h-2 rounded" style={{ backgroundColor: 'var(--border-strong)' }} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div
            className="rounded-lg border p-4"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <Code2 className="h-4 w-4" style={{ color: 'var(--accent-text)' }} />
            <p className="mt-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              API & Business Logic
            </p>
            <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Validated endpoints, role-based access, clean error handling.
            </p>
          </div>

          <div
            className="rounded-lg border p-4"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <Database className="h-4 w-4" style={{ color: 'var(--accent-text)' }} />
            <p className="mt-2.5 text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              Structured Storage
            </p>
            <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Persistent schemas designed around real business records.
            </p>
          </div>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <span>Discovery · Planning · Design · Engineering · Delivery</span>
      </div>
    </div>
  );
}
