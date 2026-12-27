'use client';

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Film,
  Image as ImageIcon,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { HoverVideoMedia } from '../../components/HoverVideoMedia';
import { RichTextView } from '../../components/RichTextView';
import { useToast } from '../../context/ToastContext';
import { ICON_OPTIONS } from '../../lib/icons';
import type { MediaAsset, Project, ProjectFeature, ProjectGalleryItem } from '../../types';
import { AdminMediaModal } from './AdminMediaModal';

function makeSlug(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const EMPTY_PROJECT: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> = {
  title: '',
  slug: '',
  category: 'Web Application',
  shortDescription: '',
  overview: '',
  problem: '',
  solution: '',
  features: [],
  technologies: [],
  coverImage: '',
  coverVideo: '',
  coverAlt: '',
  gallery: [],
  liveDemoUrl: '',
  sourceCodeUrl: '',
  attribution: '',
  disclaimer: '',
  outcome: '',
  engineeringHighlights: [],
  featured: false,
  status: 'draft',
  order: 0,
  seoTitle: '',
  seoDescription: '',
  socialImage: '',
};

function FormattingToolbar({ onInsert }: { onInsert: (snippet: string) => void }) {
  const buttons = [
    { label: 'Heading', snippet: '\n## Subheading\n' },
    { label: 'Bold', snippet: '**bold text**' },
    { label: 'Italic', snippet: '*italic text*' },
    { label: 'Bullets', snippet: '\n- Point one\n- Point two\n' },
    { label: 'Link', snippet: '[Link text](https://example.com)' },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5 pb-1.5">
      {buttons.map((b) => (
        <button
          key={b.label}
          type="button"
          onClick={() => onInsert(b.snippet)}
          className="rounded border px-2 py-0.5 text-[11px] font-medium transition-colors"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-secondary)',
          }}
        >
          {b.label}
        </button>
      ))}
    </div>
  );
}

export function ProjectEditor({
  initialProject,
  saving,
  onSave,
  onCancel,
}: {
  initialProject: Project | null;
  saving: boolean;
  onSave: (payload: Partial<Project>) => Promise<void>;
  onCancel: () => void;
}) {
  const { showToast } = useToast();
  const [form, setForm] = useState<Omit<Project, 'id' | 'createdAt' | 'updatedAt'>>(() => {
    if (!initialProject) return { ...EMPTY_PROJECT };
    const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = initialProject;
    return {
      ...EMPTY_PROJECT,
      ...rest,
      features: rest.features.map((f) => ({ ...f })),
      gallery: rest.gallery.map((g) => ({ ...g })),
      technologies: [...rest.technologies],
      engineeringHighlights: [...rest.engineeringHighlights],
    };
  });

  const [slugTouched, setSlugTouched] = useState(Boolean(initialProject));
  const [techInput, setTechInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [mediaTarget, setMediaTarget] = useState<
    | { kind: 'coverImage' }
    | { kind: 'coverVideo' }
    | { kind: 'galleryAdd' }
    | { kind: 'galleryImage'; index: number }
    | { kind: 'galleryVideo'; index: number }
    | { kind: 'social' }
    | null
  >(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  function setField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleTitleChange(val: string) {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : makeSlug(val),
    }));
  }

  function handleAddFeature() {
    const item: ProjectFeature = {
      id: `feat-${Date.now()}`,
      title: '',
      description: '',
      icon: 'Layers',
    };
    setField('features', [...form.features, item]);
  }

  function handleAddTech() {
    const val = techInput.trim();
    if (!val) return;
    if (!form.technologies.includes(val)) {
      setField('technologies', [...form.technologies, val]);
    }
    setTechInput('');
  }

  function handleAddHighlight() {
    const val = highlightInput.trim();
    if (!val) return;
    setField('engineeringHighlights', [...form.engineeringHighlights, val]);
    setHighlightInput('');
  }

  function handleMediaSelected(asset: MediaAsset) {
    if (!mediaTarget) return;
    if (mediaTarget.kind === 'coverImage') {
      setField('coverImage', asset.url);
      if (!form.coverAlt) setField('coverAlt', asset.alt || form.title);
    } else if (mediaTarget.kind === 'coverVideo') {
      setField('coverVideo', asset.url);
    } else if (mediaTarget.kind === 'social') {
      setField('socialImage', asset.url);
    } else if (mediaTarget.kind === 'galleryAdd') {
      const next: ProjectGalleryItem = {
        id: `gal-${Date.now()}`,
        url: asset.url,
        videoUrl: '',
        alt: asset.alt || form.title,
        caption: asset.alt || '',
        order: form.gallery.length,
      };
      setField('gallery', [...form.gallery, next]);
    } else if (mediaTarget.kind === 'galleryImage') {
      const copy = [...form.gallery];
      copy[mediaTarget.index] = { ...copy[mediaTarget.index], url: asset.url };
      setField('gallery', copy);
    } else if (mediaTarget.kind === 'galleryVideo') {
      const copy = [...form.gallery];
      copy[mediaTarget.index] = { ...copy[mediaTarget.index], videoUrl: asset.url };
      setField('gallery', copy);
    }
  }

  function moveGallery(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= form.gallery.length) return;
    const copy = [...form.gallery];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setField(
      'gallery',
      copy.map((item, i) => ({ ...item, order: i }))
    );
  }

  async function submitWithStatus(statusOverride?: 'published' | 'draft') {
    if (form.title.trim().length < 2) {
      showToast('Project title is required.', 'error');
      return;
    }
    if (form.category.trim().length < 2) {
      showToast('Project category is required.', 'error');
      return;
    }
    if (form.shortDescription.trim().length < 4) {
      showToast('Please provide a short project description.', 'error');
      return;
    }

    const cleanedFeatures = form.features.filter((f) => f.title.trim().length > 0);
    await onSave({
      ...form,
      features: cleanedFeatures,
      status: statusOverride ?? form.status,
      slug: makeSlug(form.slug || form.title),
    });
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitWithStatus();
  }

  const inputStyle = {
    backgroundColor: 'var(--bg-canvas)',
    borderColor: 'var(--border-strong)',
    color: 'var(--text-primary)',
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            aria-label="Back to projects"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {initialProject ? 'Edit project' : 'New project'}
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {form.status === 'published' ? 'Published on public portfolio' : 'Draft (hidden from public site)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Preview
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void submitWithStatus('draft')}
            className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
            }}
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void submitWithStatus('published')}
            className="inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-60"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving...' : 'Publish'}
          </button>
        </div>
      </div>

      {/* Section 1: Basic Info */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Basic details</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Project title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. FINORA — Digital Banking Platform"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              URL slug
            </label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setField('slug', e.target.value);
              }}
              placeholder="finora"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 font-mono text-sm outline-none"
              style={inputStyle}
            />
            <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Public path: /work/{makeSlug(form.slug || form.title) || 'slug'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Category / industry *
            </label>
            <input
              type="text"
              required
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              placeholder="Fintech / Financial Technology"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Short one-line description *
            </label>
            <textarea
              rows={2}
              required
              value={form.shortDescription}
              onChange={(e) => setField('shortDescription', e.target.value)}
              placeholder="Concise summary shown on project cards and the case study hero."
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Cover & Gallery */}
      <section
        className="space-y-5 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h2 className="font-display text-base font-semibold">Cover media &amp; project gallery</h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            Pair each image with a Cloudinary video. On the site, the image displays first and the
            video plays slowly on hover.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="md:col-span-4">
            <HoverVideoMedia
              imageSrc={form.coverImage}
              videoSrc={form.coverVideo}
              alt={form.coverAlt || form.title}
              fallbackTitle="No cover image"
              playbackRate={0.6}
              className="aspect-[4/3] w-full rounded-lg border"
            />
            {form.coverVideo && (
              <p className="mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Hover preview to test slow video playback.
              </p>
            )}
          </div>
          <div className="space-y-3 md:col-span-8">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setMediaTarget({ kind: 'coverImage' })}
                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Choose / Upload Cover Image
              </button>
              {form.coverImage && (
                <button
                  type="button"
                  onClick={() => setField('coverImage', '')}
                  className="rounded-md px-3 py-1.5 text-xs"
                  style={{ color: 'var(--danger)' }}
                >
                  Remove Image
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.coverImage}
              onChange={(e) => setField('coverImage', e.target.value)}
              placeholder="Cloudinary image URL (https://res.cloudinary.com/...)"
              className="w-full rounded-md border px-3 py-2 text-xs outline-none"
              style={inputStyle}
            />
            <input
              type="text"
              value={form.coverAlt}
              onChange={(e) => setField('coverAlt', e.target.value)}
              placeholder="Descriptive alt text for cover image"
              className="w-full rounded-md border px-3 py-2 text-xs outline-none"
              style={inputStyle}
            />

            <div className="border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMediaTarget({ kind: 'coverVideo' })}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                  Choose / Upload Hover Video
                </button>
                {form.coverVideo && (
                  <button
                    type="button"
                    onClick={() => setField('coverVideo', '')}
                    className="rounded-md px-3 py-1.5 text-xs"
                    style={{ color: 'var(--danger)' }}
                  >
                    Remove Video
                  </button>
                )}
              </div>
              <input
                type="text"
                value={form.coverVideo || ''}
                onChange={(e) => setField('coverVideo', e.target.value)}
                placeholder="Paired Cloudinary hover video URL (https://res.cloudinary.com/...)"
                className="mt-2 w-full rounded-md border px-3 py-2 text-xs outline-none"
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Project gallery (image + hover video pairs)</h3>
            <button
              type="button"
              onClick={() => setMediaTarget({ kind: 'galleryAdd' })}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Gallery Item
            </button>
          </div>

          {form.gallery.length === 0 ? (
            <p className="mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
              No gallery items added yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {form.gallery.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-12 sm:items-start"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
                >
                  <div className="sm:col-span-3">
                    <HoverVideoMedia
                      imageSrc={item.url}
                      videoSrc={item.videoUrl}
                      alt={item.alt}
                      playbackRate={0.6}
                      className="aspect-[16/10] w-full rounded"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-7">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.url}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], url: e.target.value };
                          setField('gallery', copy);
                        }}
                        placeholder="Image URL"
                        className="flex-1 rounded border px-2.5 py-1.5 text-xs outline-none"
                        style={inputStyle}
                      />
                      <button
                        type="button"
                        onClick={() => setMediaTarget({ kind: 'galleryImage', index: idx })}
                        className="shrink-0 rounded border px-2.5 py-1.5 text-[11px] font-medium"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                      >
                        Image
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.videoUrl || ''}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], videoUrl: e.target.value };
                          setField('gallery', copy);
                        }}
                        placeholder="Paired hover video URL (Cloudinary)"
                        className="flex-1 rounded border px-2.5 py-1.5 text-xs outline-none"
                        style={inputStyle}
                      />
                      <button
                        type="button"
                        onClick={() => setMediaTarget({ kind: 'galleryVideo', index: idx })}
                        className="inline-flex shrink-0 items-center gap-1 rounded border px-2.5 py-1.5 text-[11px] font-medium"
                        style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                      >
                        <Film className="h-3 w-3" aria-hidden="true" />
                        Video
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={item.caption}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], caption: e.target.value };
                          setField('gallery', copy);
                        }}
                        placeholder="Caption"
                        className="w-full rounded border px-2.5 py-1.5 text-xs outline-none"
                        style={inputStyle}
                      />
                      <input
                        type="text"
                        value={item.alt}
                        onChange={(e) => {
                          const copy = [...form.gallery];
                          copy[idx] = { ...copy[idx], alt: e.target.value };
                          setField('gallery', copy);
                        }}
                        placeholder="Accessible alt text"
                        className="w-full rounded border px-2.5 py-1.5 text-xs outline-none"
                        style={inputStyle}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-1 sm:col-span-2">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveGallery(idx, -1)}
                      aria-label="Move item up"
                      className="rounded p-1.5 disabled:opacity-30"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.gallery.length - 1}
                      onClick={() => moveGallery(idx, 1)}
                      aria-label="Move item down"
                      className="rounded p-1.5 disabled:opacity-30"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          'gallery',
                          form.gallery.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove gallery item"
                      className="rounded p-1.5"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Case Study Content */}
      <section
        className="space-y-5 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Case study narrative</h2>

        {[
          { key: 'overview' as const, label: 'Project overview' },
          { key: 'problem' as const, label: 'The Problem' },
          { key: 'solution' as const, label: 'The Solution' },
          { key: 'outcome' as const, label: 'Outcome / conclusion' },
        ].map((block) => (
          <div key={block.key}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                {block.label}
              </label>
              <FormattingToolbar
                onInsert={(snippet) => setField(block.key, `${form[block.key]}${snippet}`)}
              />
            </div>
            <textarea
              rows={4}
              value={form[block.key]}
              onChange={(e) => setField(block.key, e.target.value)}
              className="w-full rounded-md border px-3.5 py-2.5 text-sm leading-relaxed outline-none"
              style={inputStyle}
            />
          </div>
        ))}
      </section>

      {/* Section 4: Key Features, Technologies & Engineering Highlights */}
      <section
        className="space-y-6 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Key features</h2>
            <button
              type="button"
              onClick={handleAddFeature}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Feature
            </button>
          </div>
          <div className="mt-4 space-y-3">
            {form.features.map((feat, idx) => (
              <div
                key={feat.id}
                className="grid grid-cols-1 gap-3 rounded-lg border p-3 sm:grid-cols-12"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <input
                  type="text"
                  value={feat.title}
                  onChange={(e) => {
                    const copy = [...form.features];
                    copy[idx] = { ...copy[idx], title: e.target.value };
                    setField('features', copy);
                  }}
                  placeholder="Feature title"
                  className="rounded border px-2.5 py-1.5 text-xs outline-none sm:col-span-4"
                  style={inputStyle}
                />
                <select
                  value={feat.icon || 'Layers'}
                  onChange={(e) => {
                    const copy = [...form.features];
                    copy[idx] = { ...copy[idx], icon: e.target.value };
                    setField('features', copy);
                  }}
                  className="rounded border px-2.5 py-1.5 text-xs outline-none sm:col-span-2"
                  style={inputStyle}
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={feat.description}
                  onChange={(e) => {
                    const copy = [...form.features];
                    copy[idx] = { ...copy[idx], description: e.target.value };
                    setField('features', copy);
                  }}
                  placeholder="Short explanation"
                  className="rounded border px-2.5 py-1.5 text-xs outline-none sm:col-span-5"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      'features',
                      form.features.filter((_, i) => i !== idx)
                    )
                  }
                  aria-label="Remove feature"
                  className="inline-flex items-center justify-center rounded p-1.5 sm:col-span-1"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Technologies */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-semibold">Technologies used</h3>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTech();
                }
              }}
              placeholder="Add technology (e.g. React, Node.js)"
              className="flex-1 rounded-md border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={handleAddTech}
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              Add
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {form.technologies.map((tech, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                {tech}
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      'technologies',
                      form.technologies.filter((_, i) => i !== idx)
                    )
                  }
                  aria-label={`Remove ${tech}`}
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Engineering Highlights */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-semibold">Engineering highlights</h3>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={highlightInput}
              onChange={(e) => setHighlightInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddHighlight();
                }
              }}
              placeholder="Add an architectural or engineering decision..."
              className="flex-1 rounded-md border px-3 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={handleAddHighlight}
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              Add
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {form.engineeringHighlights.map((h, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
              >
                <span>{h}</span>
                <button
                  type="button"
                  onClick={() =>
                    setField(
                      'engineeringHighlights',
                      form.engineeringHighlights.filter((_, i) => i !== idx)
                    )
                  }
                  aria-label="Remove highlight"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Section 5: Links, Attribution, Publishing & SEO */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Links, attribution & publishing</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Live demo URL (optional)
            </label>
            <input
              type="url"
              value={form.liveDemoUrl}
              onChange={(e) => setField('liveDemoUrl', e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Source code URL (optional)
            </label>
            <input
              type="url"
              value={form.sourceCodeUrl}
              onChange={(e) => setField('sourceCodeUrl', e.target.value)}
              placeholder="https://github.com/..."
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Attribution (optional)
            </label>
            <input
              type="text"
              value={form.attribution}
              onChange={(e) => setField('attribution', e.target.value)}
              placeholder="Self-initiated portfolio showcase by Simplify.dev"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Display order
            </label>
            <input
              type="number"
              min={0}
              value={form.order}
              onChange={(e) => setField('order', Number(e.target.value) || 0)}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm tabular-nums outline-none"
              style={inputStyle}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Showcase notice / disclaimer (optional)
            </label>
            <textarea
              rows={2}
              value={form.disclaimer}
              onChange={(e) => setField('disclaimer', e.target.value)}
              placeholder="Optional transparency notice about simulated or concept data."
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>

          <div className="flex items-center gap-6 md:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setField('featured', e.target.checked)}
                className="h-4 w-4 accent-blue-600"
              />
              Feature on homepage
            </label>

            <label className="inline-flex items-center gap-2 text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
              <select
                value={form.status}
                onChange={(e) => setField('status', e.target.value as 'published' | 'draft')}
                className="rounded border px-2.5 py-1 text-xs outline-none"
                style={inputStyle}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {/* Section 6: SEO */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Search & social metadata</h2>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              SEO title
            </label>
            <input
              type="text"
              value={form.seoTitle}
              onChange={(e) => setField('seoTitle', e.target.value)}
              placeholder="Project Title | Simplify.dev"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              SEO description
            </label>
            <textarea
              rows={2}
              value={form.seoDescription}
              onChange={(e) => setField('seoDescription', e.target.value)}
              placeholder="Brief summary for search results and social previews."
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Social preview image (optional)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={form.socialImage}
                onChange={(e) => setField('socialImage', e.target.value)}
                placeholder="Defaults to cover image"
                className="flex-1 rounded-md border px-3.5 py-2 text-sm outline-none"
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setMediaTarget({ kind: 'social' })}
                className="rounded-md border px-3 py-2 text-xs font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                Pick
              </button>
            </div>
          </div>
        </div>
      </section>

      <AdminMediaModal
        open={mediaTarget !== null}
        acceptType={
          mediaTarget?.kind === 'coverVideo' || mediaTarget?.kind === 'galleryVideo'
            ? 'video'
            : 'image'
        }
        onClose={() => setMediaTarget(null)}
        onSelect={handleMediaSelected}
      />

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Project preview"
          className="fixed inset-0 z-[115] overflow-y-auto p-4 sm:p-8"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.78)' }}
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="mx-auto max-w-4xl rounded-2xl border p-6 sm:p-10"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                Case Study Preview ({form.status})
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                <X className="h-3.5 w-3.5" /> Close Preview
              </button>
            </div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {form.category} {form.attribution ? `· ${form.attribution}` : ''}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold">{form.title || 'Untitled Project'}</h2>
            <p className="mt-3 text-base" style={{ color: 'var(--text-secondary)' }}>
              {form.shortDescription}
            </p>
            <HoverVideoMedia
              imageSrc={form.coverImage}
              videoSrc={form.coverVideo}
              alt={form.coverAlt || form.title}
              fallbackTitle={form.title || 'Cover image'}
              playbackRate={0.6}
              className="mt-6 aspect-[16/9] w-full rounded-xl border"
            />
            {form.overview && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">Overview</h3>
                <RichTextView content={form.overview} className="mt-2 text-sm" />
              </div>
            )}
            {form.problem && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">The Problem</h3>
                <RichTextView content={form.problem} className="mt-2 text-sm" />
              </div>
            )}
            {form.solution && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">The Solution</h3>
                <RichTextView content={form.solution} className="mt-2 text-sm" />
              </div>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
