'use client';

import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import { DynamicIcon, ICON_OPTIONS } from '../../lib/icons';
import type { Service } from '../../types';

export function AdminServicesView({
  services,
  onReload,
}: {
  services: Service[];
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);

  function startNew() {
    setEditing({
      title: '',
      description: '',
      details: '',
      icon: 'Code2',
      ctaLabel: 'Discuss project',
      ctaLink: '/contact',
      published: true,
    });
  }

  async function handleSave() {
    if (!token || !editing) return;
    if (!editing.title?.trim() || !editing.description?.trim()) {
      showToast('Title and description are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) {
        await adminApi.updateService(token, editing.id, editing);
        showToast('Service updated.');
      } else {
        await adminApi.createService(token, editing);
        showToast('Service added.');
      }
      await onReload();
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleMove(idx: number, dir: -1 | 1) {
    if (!token) return;
    const target = idx + dir;
    if (target < 0 || target >= services.length) return;
    const ids = services.map((s) => s.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(target, 0, moved);
    await adminApi.reorderServices(token, ids);
    await onReload();
    showToast('Service order updated.');
  }

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteService(token, deleteTarget.id);
      await onReload();
      showToast('Service deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Services</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Manage studio offerings displayed on the homepage and Services page.
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Service
        </button>
      </div>

      {editing && (
        <div
          className="space-y-4 rounded-xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              {editing.id ? 'Edit service' : 'New service'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Cancel editing service"
              className="rounded p-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Title *
              </label>
              <input
                type="text"
                value={editing.title || ''}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Icon
              </label>
              <select
                value={editing.icon || 'Code2'}
                onChange={(e) => setEditing({ ...editing, icon: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Short description *
              </label>
              <textarea
                rows={2}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Detailed content (optional)
              </label>
              <textarea
                rows={3}
                value={editing.details || ''}
                onChange={(e) => setEditing({ ...editing, details: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                CTA label
              </label>
              <input
                type="text"
                value={editing.ctaLabel || ''}
                onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                CTA link
              </label>
              <input
                type="text"
                value={editing.ctaLink || ''}
                onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })}
                className="mt-1.5 w-full rounded-md border px-3 py-2 text-sm outline-none"
                style={inputStyle}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editing.published !== false}
                onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                className="h-4 w-4 accent-blue-600"
              />
              Published on public site
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-md border px-4 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {saving ? 'Saving...' : 'Save Service'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className="divide-y rounded-xl border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        {services.length === 0 ? (
          <p className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No services added yet.
          </p>
        ) : (
          services.map((service, idx) => (
            <div
              key={service.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--accent-text)',
                  }}
                >
                  <DynamicIcon name={service.icon} className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {service.title}
                  </p>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {service.description}
                  </p>
                  <p
                    className="mt-1 text-[11px] font-medium"
                    style={{ color: service.published ? 'var(--success)' : 'var(--warning)' }}
                  >
                    {service.published ? 'Published' : 'Unpublished'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void handleMove(idx, -1)}
                  aria-label="Move service up"
                  className="rounded border p-1.5 disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === services.length - 1}
                  onClick={() => void handleMove(idx, 1)}
                  aria-label="Move service down"
                  className="rounded border p-1.5 disabled:opacity-30"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditing({ ...service })}
                  aria-label="Edit service"
                  className="rounded border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-text)' }}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(service)}
                  aria-label="Delete service"
                  className="rounded border p-1.5"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        description={`Remove "${deleteTarget?.title || ''}" permanently?`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
