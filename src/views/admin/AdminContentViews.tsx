'use client';

import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SmartImage } from '../../components/SmartImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import type { AboutContent, HomepageContent, ProcessStep } from '../../types';
import { AdminMediaModal } from './AdminMediaModal';

const inputStyle = {
  backgroundColor: 'var(--bg-canvas)',
  borderColor: 'var(--border-strong)',
  color: 'var(--text-primary)',
};

export function AdminHomepageView({
  homepage,
  onReload,
}: {
  homepage: HomepageContent | null;
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<HomepageContent | null>(homepage);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (homepage) setForm(homepage);
  }, [homepage]);

  if (!form) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || !form) return;
    setSaving(true);
    try {
      await adminApi.updateHomepage(token, form);
      await onReload();
      showToast('Homepage content updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Homepage</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Update hero messaging, visual style, section headings, and closing call-to-action.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Hero section</h2>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Headline
          </label>
          <input
            type="text"
            value={form.heroHeadline}
            onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Supporting text
          </label>
          <textarea
            rows={3}
            value={form.heroSupportingText}
            onChange={(e) => setForm({ ...form, heroSupportingText: e.target.value })}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Primary CTA label
            </label>
            <input
              type="text"
              value={form.primaryCtaLabel}
              onChange={(e) => setForm({ ...form, primaryCtaLabel: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Primary CTA link
            </label>
            <input
              type="text"
              value={form.primaryCtaLink}
              onChange={(e) => setForm({ ...form, primaryCtaLink: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Secondary CTA label
            </label>
            <input
              type="text"
              value={form.secondaryCtaLabel}
              onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Secondary CTA link
            </label>
            <input
              type="text"
              value={form.secondaryCtaLink}
              onChange={(e) => setForm({ ...form, secondaryCtaLink: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Hero visual composition
            </label>
            <select
              value={form.heroVisualStyle}
              onChange={(e) =>
                setForm({
                  ...form,
                  heroVisualStyle: e.target.value as 'architecture' | 'grid' | 'minimal',
                })
              }
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            >
              <option value="architecture">Software Architecture Panel</option>
              <option value="grid">Capability Blueprint Grid</option>
              <option value="minimal">Minimal Geometric Matrix</option>
            </select>
          </div>
        </div>
      </section>

      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Section headings & closing CTA</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Selected Work heading
            </label>
            <input
              type="text"
              value={form.workSectionHeading}
              onChange={(e) => setForm({ ...form, workSectionHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Services heading
            </label>
            <input
              type="text"
              value={form.servicesSectionHeading}
              onChange={(e) => setForm({ ...form, servicesSectionHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Selected Work description
            </label>
            <textarea
              rows={2}
              value={form.workSectionDescription}
              onChange={(e) => setForm({ ...form, workSectionDescription: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Services description
            </label>
            <textarea
              rows={2}
              value={form.servicesSectionDescription}
              onChange={(e) => setForm({ ...form, servicesSectionDescription: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              About section label
            </label>
            <input
              type="text"
              value={form.aboutSectionHeading}
              onChange={(e) => setForm({ ...form, aboutSectionHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Process section heading
            </label>
            <input
              type="text"
              value={form.processSectionHeading}
              onChange={(e) => setForm({ ...form, processSectionHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Process description
            </label>
            <input
              type="text"
              value={form.processSectionDescription}
              onChange={(e) => setForm({ ...form, processSectionDescription: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Contact CTA heading
            </label>
            <input
              type="text"
              value={form.contactCtaHeading}
              onChange={(e) => setForm({ ...form, contactCtaHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Contact CTA description
            </label>
            <input
              type="text"
              value={form.contactCtaDescription}
              onChange={(e) => setForm({ ...form, contactCtaDescription: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Contact CTA button label
            </label>
            <input
              type="text"
              value={form.contactCtaButtonLabel}
              onChange={(e) => setForm({ ...form, contactCtaButtonLabel: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>
      </section>
    </form>
  );
}

export function AdminAboutView({
  about,
  onReload,
}: {
  about: AboutContent | null;
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<AboutContent | null>(about);
  const [focusInput, setFocusInput] = useState('');
  const [capInput, setCapInput] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (about) setForm(about);
  }, [about]);

  if (!form) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || !form) return;
    setSaving(true);
    try {
      await adminApi.updateAbout(token, form);
      await onReload();
      showToast('About content updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">About</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Manage founder introduction, studio biography, focus areas, and capabilities.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Founder name
            </label>
            <input
              type="text"
              value={form.founderName}
              onChange={(e) => setForm({ ...form, founderName: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Role title
            </label>
            <input
              type="text"
              value={form.roleTitle}
              onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Introduction heading
            </label>
            <input
              type="text"
              value={form.introHeading}
              onChange={(e) => setForm({ ...form, introHeading: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Biography (blank lines create paragraphs)
            </label>
            <textarea
              rows={6}
              value={form.biography}
              onChange={(e) => setForm({ ...form, biography: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm leading-relaxed outline-none"
              style={inputStyle}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t pt-5 md:grid-cols-12" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="md:col-span-3">
            <SmartImage
              src={form.profileImage}
              alt={form.profileImageAlt || form.founderName}
              fallbackTitle="Optional profile image"
              className="aspect-[4/3] w-full rounded-lg border"
            />
          </div>
          <div className="space-y-2.5 md:col-span-9">
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Profile image (optional)
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMediaOpen(true)}
                className="rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                Choose / Upload
              </button>
              {form.profileImage && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, profileImage: '' })}
                  className="text-xs"
                  style={{ color: 'var(--danger)' }}
                >
                  Remove
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.profileImageAlt}
              onChange={(e) => setForm({ ...form, profileImageAlt: e.target.value })}
              placeholder="Image alt text"
              className="w-full rounded-md border px-3 py-1.5 text-xs outline-none"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Focus areas */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-semibold">Professional focus areas</h3>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={focusInput}
              onChange={(e) => setFocusInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (focusInput.trim()) {
                    setForm({ ...form, focusAreas: [...form.focusAreas, focusInput.trim()] });
                    setFocusInput('');
                  }
                }
              }}
              placeholder="Add focus area..."
              className="flex-1 rounded-md border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => {
                if (focusInput.trim()) {
                  setForm({ ...form, focusAreas: [...form.focusAreas, focusInput.trim()] });
                  setFocusInput('');
                }
              }}
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {form.focusAreas.map((area, i) => (
              <li
                key={i}
                className="flex items-center justify-between rounded border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <span>{area}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, focusAreas: form.focusAreas.filter((_, idx) => idx !== i) })
                  }
                  style={{ color: 'var(--danger)' }}
                  aria-label="Remove focus area"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Capabilities */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-semibold">Skills & capabilities</h3>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={capInput}
              onChange={(e) => setCapInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (capInput.trim()) {
                    setForm({ ...form, capabilities: [...form.capabilities, capInput.trim()] });
                    setCapInput('');
                  }
                }
              }}
              placeholder="Add skill or technology..."
              className="flex-1 rounded-md border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => {
                if (capInput.trim()) {
                  setForm({ ...form, capabilities: [...form.capabilities, capInput.trim()] });
                  setCapInput('');
                }
              }}
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Add
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {form.capabilities.map((cap, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                {cap}
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      capabilities: form.capabilities.filter((_, idx) => idx !== i),
                    })
                  }
                  style={{ color: 'var(--text-muted)' }}
                  aria-label={`Remove ${cap}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </section>

      <AdminMediaModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) =>
          setForm({ ...form, profileImage: asset.url, profileImageAlt: asset.alt || form.founderName })
        }
      />
    </form>
  );
}

export function AdminProcessView({
  steps,
  onReload,
}: {
  steps: ProcessStep[];
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [editing, setEditing] = useState<Partial<ProcessStep> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProcessStep | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!token || !editing) return;
    if (!editing.title?.trim() || !editing.description?.trim()) {
      showToast('Step title and description are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editing.id) {
        await adminApi.updateProcess(token, editing.id, editing);
        showToast('Process step updated.');
      } else {
        await adminApi.createProcess(token, editing);
        showToast('Process step added.');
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
    if (target < 0 || target >= steps.length) return;
    const ids = steps.map((s) => s.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(target, 0, moved);
    await adminApi.reorderProcess(token, ids);
    await onReload();
    showToast('Process order updated.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Process</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Add, edit, remove, and reorder your studio delivery workflow steps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ title: '', description: '' })}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Step
        </button>
      </div>

      {editing && (
        <div
          className="space-y-4 rounded-xl border p-6"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        >
          <h2 className="font-display text-base font-semibold">
            {editing.id ? 'Edit process step' : 'New process step'}
          </h2>
          <input
            type="text"
            placeholder="Step title (e.g. Discovery)"
            value={editing.title || ''}
            onChange={(e) => setEditing({ ...editing, title: e.target.value })}
            className="w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
          <textarea
            rows={2}
            placeholder="Step description..."
            value={editing.description || ''}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-md border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              {saving ? 'Saving...' : 'Save Step'}
            </button>
          </div>
        </div>
      )}

      <div
        className="divide-y rounded-xl border"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        {steps.map((step, idx) => (
          <div
            key={step.id}
            className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-start gap-4">
              <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--accent-text)' }}>
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="text-sm font-semibold">{step.title}</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {step.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => void handleMove(idx, -1)}
                aria-label="Move step up"
                className="rounded border p-1.5 disabled:opacity-30"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === steps.length - 1}
                onClick={() => void handleMove(idx, 1)}
                aria-label="Move step down"
                className="rounded border p-1.5 disabled:opacity-30"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditing({ ...step })}
                className="rounded border px-3 py-1.5 text-xs font-medium"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-text)' }}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(step)}
                aria-label="Delete step"
                className="rounded border p-1.5"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete process step?"
        description={`Remove "${deleteTarget?.title || ''}"? Remaining steps will be renumbered automatically.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!token || !deleteTarget) return;
          await adminApi.deleteProcess(token, deleteTarget.id);
          await onReload();
          setDeleteTarget(null);
          showToast('Process step deleted.');
        }}
      />
    </div>
  );
}
