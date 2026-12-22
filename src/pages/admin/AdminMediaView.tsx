import { Copy, Search, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SmartImage } from '../../components/SmartImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import { formatBytes, formatDate } from '../../lib/seo';
import type { MediaAsset } from '../../types';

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
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);

  const filtered = media.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return m.originalName.toLowerCase().includes(q) || m.alt.toLowerCase().includes(q);
  });

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    try {
      await adminApi.uploadMedia(token, file, file.name.replace(/\.[^.]+$/, ''));
      await onReload();
      showToast('Image uploaded successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Image path copied.');
    } catch {
      showToast('Unable to copy automatically.', 'info');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Media library
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Upload and manage JPEG, PNG, and WebP images (max 5 MB each). Files are stored on disk
            outside the database.
          </p>
        </div>

        <label
          className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-md px-4 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {uploading ? 'Uploading...' : 'Upload Image'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => void handleUpload(e)}
          />
        </label>
      </div>

      <div className="relative max-w-sm">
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
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="overflow-hidden rounded-xl border"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            >
              <SmartImage
                src={asset.url}
                alt={asset.alt || asset.originalName}
                fallbackTitle={asset.originalName}
                className="aspect-[16/10] w-full"
              />
              <div className="p-4">
                <p className="truncate text-sm font-medium">{asset.originalName}</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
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
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete image?"
        description={`Remove "${deleteTarget?.originalName || ''}" from the media library? Ensure no published project is still referencing it.`}
        confirmLabel="Delete Image"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!token || !deleteTarget) return;
          await adminApi.deleteMedia(token, deleteTarget.id);
          await onReload();
          setDeleteTarget(null);
          showToast('Image removed from library.');
        }}
      />
    </div>
  );
}
