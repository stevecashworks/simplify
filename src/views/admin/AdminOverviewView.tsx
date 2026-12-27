'use client';

import { ArrowRight, Plus } from 'lucide-react';
import { formatDate } from '../../lib/seo';
import type { AdminOverviewData } from '../../types';
import type { AdminSection } from './AdminLayout';

export function AdminOverviewView({
  data,
  loading,
  onNavigate,
  onCreateProject,
  onEditProject,
}: {
  data: AdminOverviewData | null;
  loading: boolean;
  onNavigate: (section: AdminSection) => void;
  onCreateProject: () => void;
  onEditProject: (id: string) => void;
}) {
  if (loading && !data) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          />
        ))}
      </div>
    );
  }

  const stats = data?.stats || {
    totalProjects: 0,
    publishedProjects: 0,
    draftProjects: 0,
    totalServices: 0,
    totalEnquiries: 0,
    unreadEnquiries: 0,
    totalMedia: 0,
  };

  const statItems = [
    { label: 'Total Projects', value: stats.totalProjects, action: () => onNavigate('projects') },
    { label: 'Published Projects', value: stats.publishedProjects, action: () => onNavigate('projects') },
    { label: 'Draft Projects', value: stats.draftProjects, action: () => onNavigate('projects') },
    { label: 'Total Services', value: stats.totalServices, action: () => onNavigate('services') },
    { label: 'Total Enquiries', value: stats.totalEnquiries, action: () => onNavigate('enquiries') },
    { label: 'Unread Enquiries', value: stats.unreadEnquiries, action: () => onNavigate('enquiries') },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Studio overview
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Manage portfolio projects, site copy, media assets, and client enquiries from one console.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateProject}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Project
        </button>
      </div>

      {/* Real DB Counts */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {statItems.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="rounded-xl border p-5 text-left transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {item.label}
            </p>
            <p
              className="mt-2 font-display text-3xl font-bold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.value}
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Projects */}
        <section
          className="rounded-xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Recently updated projects</h2>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent-text)' }}
            >
              Manage
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {!data?.recentProjects.length ? (
              <p className="py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                No projects yet. Create your first case study to get started.
              </p>
            ) : (
              data.recentProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onEditProject(project.id)}
                  className="flex w-full items-center justify-between gap-4 py-3 text-left transition-opacity hover:opacity-85"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {project.title}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {project.category} · {project.status === 'published' ? 'Published' : 'Draft'}
                      {project.featured ? ' · Featured' : ''}
                    </p>
                  </div>
                  <span
                    className="shrink-0 font-mono text-[11px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatDate(project.updatedAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Recent Enquiries */}
        <section
          className="rounded-xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Recent enquiries</h2>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent-text)' }}
            >
              View inbox
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {!data?.recentEnquiries.length ? (
              <p className="py-6 text-sm" style={{ color: 'var(--text-muted)' }}>
                No enquiries submitted yet. Submissions from the contact form appear here.
              </p>
            ) : (
              data.recentEnquiries.map((enquiry) => (
                <button
                  key={enquiry.id}
                  type="button"
                  onClick={() => onNavigate('enquiries')}
                  className="flex w-full items-center justify-between gap-4 py-3 text-left transition-opacity hover:opacity-85"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {enquiry.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                      {enquiry.projectType} · {enquiry.status}
                    </p>
                  </div>
                  <span
                    className="shrink-0 font-mono text-[11px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {formatDate(enquiry.createdAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
