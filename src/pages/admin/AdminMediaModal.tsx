import { Check, Search, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { SmartImage } from '../../components/SmartImage';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import { formatBytes } from '../../lib/seo';
import type { MediaAsset } from '../../types';

export function AdminMediaModal({
  open,
  onClose,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: MediaAsset) => void;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedUrl, setSelectedUrl] = useState('');

  useEffect(() => {
    if (!open || !token) return;
    setLoading(true);
    adminApi
      .getMedia(token)
      .then((res) => setItems(res))
      .catch(() => showToast('Could not load media library.', 'error'))
      .finally(() => setLoading(false));
  }, [open, token, showToast]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploading(true);
    try {
      const asset = await adminApi.uploadMedia(token, file, file.name.replace(/\.[^.]+$/, ''));
      setItems((prev) => [asset, ...prev]);
      setSelectedUrl(asset.url);
      showToast('Image uploaded to media library.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  if (!open) return null;

  const filtered = items.filter((m) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return m.originalName.toLowerCase().includes(q) || m.alt.toLowerCase().includes(q);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose image from Media Library"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.7)' }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-4 border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <h2 className="font-display text-lg font-semibold">Media library</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media library"
            className="rounded p-1 opacity-75 hover:opacity-100"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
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
              placeholder="Search images..."
              className="w-full rounded-md border py-1.5 pl-9 pr-3 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <label
            className="inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading ? 'Uploading...' : 'Upload Image'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => void handleUpload(e)}
              disabled={uploading}
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Loading media library...
            </p>
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No images found. Upload a JPEG, PNG, or WebP image above.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((asset) => {
                const selected = selectedUrl === asset.url;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset);
                      onClose();
                    }}
                    className="group overflow-hidden rounded-lg border text-left transition-colors"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-canvas)',
                    }}
                  >
                    <div className="relative aspect-[4/3]">
                      <SmartImage
                        src={asset.url}
                        alt={asset.alt || asset.originalName}
                        fallbackTitle={asset.originalName}
                        className="h-full w-full"
                      />
                      {selected && (
                        <span
                          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full"
                          style={{ backgroundColor: 'var(--accent)', color: '#fff' }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5">
                      <p className="truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                        {asset.originalName}
                      </p>
                      <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatBytes(asset.sizeBytes)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
