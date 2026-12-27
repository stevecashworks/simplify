'use client';

import { Copy, Film, Search, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SmartImage } from '../../components/SmartImage';
import { UploadProgressRing } from '../../components/UploadProgressRing';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import {
  isVideoAsset,
  uploadMediaToCloudinary,
  type UploadProgressState,
} from '../../lib/cloudinary';
import { formatBytes, formatDate } from '../../lib/seo';
import type { MediaAsset } from '../../types';

function VideoCardPreview({ src }: { src: string }) {
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden" style={{ backgroundColor: '#09090b' }}>
      <video
        src={src}
        muted
        loop
        playsInline
        preload="metadata"
        onMouseEnter={(e) => {
          e.currentTarget.playbackRate = 0.6;
          void e.currentTarget.play().catch(() => {});
        }}
        onMouseLeave={(e) => {
          e.currentTarget.pause();
        }}
        className="h-full w-full object-cover"
      />
      <span
        className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold"
        style={{ backgroundColor: 'rgba(9,9,11,0.72)', color: '#fff' }}
      >
        <Film className="h-3 w-3" aria-hidden="true" />
        Video
      </span>
    </div>
  );
}

export function AdminMediaView({
  media,
  onReload,
}: {
  media: MediaAsset[];
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [uploading, setUploading] = useState<'image' | 'video' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);

  useEffect(() => {
    if (uploadProgress?.stage !== 'done') return;
    const timer = window.setTimeout(() => setUploadProgress(null), 4000);
    return () => window.clearTimeout(timer);
  }, [uploadProgress?.stage]);

  const filtered = media.filter((m) => {
    const isVid = isVideoAsset(m);
    if (typeFilter === 'image' && isVid) return false;
    if (typeFilter === 'video' && !isVid) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return m.originalName.toLowerCase().includes(q) || m.alt.toLowerCase().includes(q);
  });

  async function handleUpload(e: ChangeEvent<HTMLInputElement>, expected: 'image' | 'video') {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(expected);
    setUploadProgress({
      fileName: file.name,
      resourceType: expected,
      stage: 'validating',
      label: `Validating ${expected} file...`,
      percent: 2,
      loadedBytes: 0,
      totalBytes: file.size,
    });
    try {
      const uploaded = await uploadMediaToCloudinary(token, file, expected, (state) => {
        setUploadProgress(state);
      });
      setUploadProgress({
        fileName: file.name,
        resourceType: expected,
        stage: 'saving',
        label: 'Saving link to MongoDB...',
        percent: 96,
        loadedBytes: uploaded.sizeBytes,
        totalBytes: uploaded.sizeBytes,
      });
      await adminApi.registerMedia(token, {
        ...uploaded,
        alt: file.name.replace(/\.[^.]+$/, ''),
      });
      await onReload();
      setUploadProgress({
        fileName: file.name,
        resourceType: expected,
        stage: 'done',
        label: 'Upload complete',
        percent: 100,
        loadedBytes: uploaded.sizeBytes,
        totalBytes: uploaded.sizeBytes,
      });
      showToast(
        expected === 'video'
          ? 'Video uploaded to Cloudinary.'
          : 'Image uploaded to Cloudinary.'
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed.';
      setUploadProgress((prev) => ({
        fileName: file.name,
        resourceType: expected,
        stage: 'error',
        label: 'Upload failed',
        percent: prev?.percent ?? 0,
        error: message,
      }));
      showToast(message, 'error');
    } finally {
      setUploading(null);
      e.target.value = '';
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Media URL copied.');
    } catch {
      showToast('Unable to copy automatically.', 'info');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Media library
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Upload images (JPEG, PNG, WebP · max 10 MB) and hover preview videos (MP4, WebM, MOV ·
            max 50 MB). Files are stored on Cloudinary; only the links are saved in MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {uploading === 'image' ? 'Uploading...' : 'Upload Image'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading !== null}
              onChange={(e) => void handleUpload(e, 'image')}
            />
          </label>

          <label
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border px-4 py-2.5 text-sm font-semibold"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Film className="h-4 w-4" aria-hidden="true" />
            {uploading === 'video' ? 'Uploading...' : 'Upload Video'}
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="sr-only"
              disabled={uploading !== null}
              onChange={(e) => void handleUpload(e, 'video')}
            />
          </label>
        </div>
      </div>

      {uploadProgress && (
        <UploadProgressRing
          progress={uploadProgress}
          onDismiss={() => setUploadProgress(null)}
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5">
          {(['all', 'image', 'video'] as const).map((tab) => {
            const active = typeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className="rounded-md border px-3 py-1.5 text-xs font-medium capitalize transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  borderColor: active ? 'transparent' : 'var(--border-subtle)',
                }}
              >
                {tab === 'all' ? 'All Media' : `${tab}s`}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search uploaded media..."
            className="w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-xl border p-12 text-center"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No media items found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((asset) => {
            const video = isVideoAsset(asset);
            return (
              <div
                key={asset.id}
                className="overflow-hidden rounded-xl border"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                {video ? (
                  <VideoCardPreview src={asset.url} />
                ) : (
                  <SmartImage
                    src={asset.url}
                    alt={asset.alt || asset.originalName}
                    fallbackTitle={asset.originalName}
                    className="aspect-[16/10] w-full"
                  />
                )}
                <div className="p-4">
                  <p className="truncate text-sm font-medium">{asset.originalName}</p>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {video ? 'Video · ' : ''}
                    {formatBytes(asset.sizeBytes)} · {formatDate(asset.createdAt)}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyUrl(asset.url)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      aria-label="Delete media asset"
                      className="rounded-md border p-1.5"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget && isVideoAsset(deleteTarget) ? 'video' : 'image'}?`}
        description={`Remove "${deleteTarget?.originalName || ''}" from the media library? Ensure no published project is still referencing it.`}
        confirmLabel="Delete Media"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!token || !deleteTarget) return;
          try {
            const res = await adminApi.deleteMedia(token, deleteTarget.id);
            await onReload();
            setDeleteTarget(null);
            showToast(
              res.cloudinaryDeleted === false && deleteTarget.publicId
                ? 'Media record removed. Could not delete file from Cloudinary.'
                : 'Media removed from library.',
              res.cloudinaryDeleted === false && deleteTarget.publicId ? 'info' : 'success'
            );
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to delete media.', 'error');
          }
        }}
      />
    </div>
  );
}
