'use client';

import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SmartImage } from '../../components/SmartImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import type { Project } from '../../types';
import { ProjectEditor } from './ProjectEditor';

export function AdminProjectsView({
  projects,
  loading,
  editingId,
  creating,
  onStartCreate,
  onStartEdit,
  onCloseEditor,
  onReload,
}: {
  projects: Project[];
  loading: boolean;
  editingId: string | null;
  creating: boolean;
  onStartCreate: () => void;
  onStartEdit: (id: string) => void;
  onCloseEditor: () => void;
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useMemo(() => {
    const s = new Set<string>();
    projects.forEach((p) => s.add(p.category));
    return ['all', ...Array.from(s)];
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const sOk = statusFilter === 'all' || p.status === statusFilter;
      const cOk = categoryFilter === 'all' || p.category === categoryFilter;
      const qOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return sOk && cOk && qOk;
    });
  }, [projects, search, statusFilter, categoryFilter]);

  if (creating || editingId) {
    const initial = editingId ? projects.find((p) => p.id === editingId) || null : null;
    return (
      <ProjectEditor
        initialProject={initial}
        saving={saving}
        onCancel={onCloseEditor}
        onSave={async (payload) => {
          if (!token) return;
          setSaving(true);
          try {
            if (initial) {
              await adminApi.updateProject(token, initial.id, payload);
              showToast('Project updated.');
            } else {
              await adminApi.createProject(token, payload);
              showToast('Project created.');
            }
            await onReload();
            onCloseEditor();
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Could not save project.', 'error');
          } finally {
            setSaving(false);
          }
        }}
      />
    );
  }

  async function handleTogglePublish(project: Project) {
    if (!token) return;
    const next = project.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.publishProject(token, project.id, next);
      await onReload();
      showToast(next === 'published' ? 'Project published.' : 'Project moved to draft.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  }

  async function handleToggleFeature(project: Project) {
    if (!token) return;
    try {
      await adminApi.featureProject(token, project.id, !project.featured);
      await onReload();
      showToast(!project.featured ? 'Added to featured work.' : 'Removed from featured work.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    }
  }

  async function handleDuplicate(project: Project) {
    if (!token) return;
    try {
      await adminApi.duplicateProject(token, project.id);
      await onReload();
      showToast('Project duplicated as draft.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Duplicate failed.', 'error');
    }
  }

  async function handleMove(index: number, dir: -1 | 1) {
    if (!token) return;
    const target = index + dir;
    if (target < 0 || target >= projects.length) return;
    const ids = projects.map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    try {
      await adminApi.reorderProjects(token, ids);
      await onReload();
      showToast('Project order updated.');
    } catch {
      showToast('Failed to reorder projects.', 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || !token) return;
    setDeleting(true);
    try {
      await adminApi.deleteProject(token, deleteTarget.id);
      await onReload();
      showToast('Project deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const canReorder = statusFilter === 'all' && categoryFilter === 'all' && !search.trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Projects</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Create, edit, feature, reorder, and publish portfolio case studies.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartCreate}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Project
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            aria-label="Filter by status"
            className="rounded-md border px-3 py-2 text-xs font-medium outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-md border px-3 py-2 text-xs font-medium outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-xl border p-12 text-center"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="text-base font-medium">No projects found</p>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Add a new project or adjust your search filters.
          </p>
        </div>
      ) : (
        <div
          className="divide-y overflow-hidden rounded-xl border"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {filtered.map((project, idx) => (
            <div
              key={project.id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex min-w-0 items-center gap-4">
                <SmartImage
                  src={project.coverImage}
                  alt={project.coverAlt || project.title}
                  fallbackTitle={project.title}
                  className="h-16 w-24 shrink-0 rounded-md border"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {project.title}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {project.category} ·{' '}
                    <span
                      style={{
                        color: project.status === 'published' ? 'var(--success)' : 'var(--warning)',
                      }}
                    >
                      {project.status === 'published' ? 'Published' : 'Draft'}
                    </span>
                    {project.featured ? ' · Featured' : ''}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    /work/{project.slug}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {canReorder && (
                  <>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMove(idx, -1)}
                      aria-label="Move project up"
                      className="rounded border p-1.5 disabled:opacity-30"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filtered.length - 1}
                      onClick={() => void handleMove(idx, 1)}
                      aria-label="Move project down"
                      className="rounded border p-1.5 disabled:opacity-30"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => void handleToggleFeature(project)}
                  title={project.featured ? 'Remove from featured' : 'Feature on homepage'}
                  aria-label={project.featured ? 'Unfeature project' : 'Feature project'}
                  className="rounded border p-1.5"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: project.featured ? 'var(--warning)' : 'var(--text-muted)',
                  }}
                >
                  <Star className="h-3.5 w-3.5" fill={project.featured ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  onClick={() => void handleTogglePublish(project)}
                  className="rounded border px-2.5 py-1.5 text-xs font-medium"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                >
                  {project.status === 'published' ? 'Unpublish' : 'Publish'}
                </button>

                {project.status === 'published' && (
                  <Link
                    href={`/work/${project.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="View live project page"
                    className="rounded border p-1.5"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => void handleDuplicate(project)}
                  title="Duplicate"
                  aria-label="Duplicate project"
                  className="rounded border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onStartEdit(project.id)}
                  aria-label="Edit project"
                  className="rounded border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-text)' }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTarget(project)}
                  aria-label="Delete project"
                  className="rounded border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={`This permanently removes "${deleteTarget?.title || ''}" from the database. Unpublishing instead will preserve its data.`}
        confirmLabel="Delete Project"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
