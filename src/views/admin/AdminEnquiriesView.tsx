'use client';

import { Archive, Check, MailOpen, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import { formatDate } from '../../lib/seo';
import type { ContactEnquiry, EnquiryStatus } from '../../types';

export function AdminEnquiriesView({
  enquiries,
  onReload,
}: {
  enquiries: ContactEnquiry[];
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactEnquiry | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      const sOk = statusFilter === 'all' || e.status === statusFilter;
      const qOk =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.company.toLowerCase().includes(q) ||
        e.projectType.toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q);
      return sOk && qOk;
    });
  }, [enquiries, statusFilter, search]);

  const selected = enquiries.find((e) => e.id === selectedId) || null;

  async function setStatus(enquiry: ContactEnquiry, status: EnquiryStatus) {
    if (!token) return;
    try {
      await adminApi.updateEnquiryStatus(token, enquiry.id, status);
      await onReload();
      showToast(`Enquiry marked as ${status}.`);
    } catch {
      showToast('Could not update enquiry status.', 'error');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Enquiries</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
          Review and manage submissions from the public contact form.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiries..."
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
          onChange={(e) => setStatusFilter(e.target.value as 'all' | EnquiryStatus)}
          aria-label="Filter enquiries"
          className="rounded-md border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        >
          <option value="all">All</option>
          <option value="unread">Unread</option>
          <option value="read">Read</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="divide-y overflow-hidden rounded-xl border lg:col-span-5"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {filtered.length === 0 ? (
            <p className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No enquiries match your filter.
            </p>
          ) : (
            filtered.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    if (item.status === 'unread') {
                      void setStatus(item, 'read');
                    }
                  }}
                  className="block w-full p-4 text-left transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`truncate text-sm ${item.status === 'unread' ? 'font-bold' : 'font-medium'}`}
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {item.name}
                    </p>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.projectType} · {item.status}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.message}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div
          className="rounded-xl border p-6 lg:col-span-7"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          {!selected ? (
            <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
              <MailOpen className="h-8 w-8 opacity-50" style={{ color: 'var(--text-muted)' }} />
              <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
                Select an enquiry from the list to read its full details.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
                <div>
                  <h2 className="font-display text-xl font-bold">{selected.name}</h2>
                  <a
                    href={`mailto:${selected.email}`}
                    className="mt-0.5 block text-sm underline-offset-4 hover:underline"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    {selected.email}
                  </a>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {formatDate(selected.createdAt)} · Status: {selected.status}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void setStatus(selected, selected.status === 'unread' ? 'read' : 'unread')
                    }
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {selected.status === 'unread' ? 'Mark Read' : 'Mark Unread'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void setStatus(selected, 'archived')}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs font-medium"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(selected)}
                    aria-label="Delete enquiry"
                    className="rounded border p-1.5"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Company
                  </p>
                  <p className="mt-0.5 font-medium">{selected.company || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Project Type
                  </p>
                  <p className="mt-0.5 font-medium">{selected.projectType}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Budget Range
                  </p>
                  <p className="mt-0.5 font-medium">{selected.budgetRange || 'Not specified'}</p>
                </div>
              </div>

              <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Message
                </p>
                <p
                  className="mt-2 whitespace-pre-line text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {selected.message}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete enquiry?"
        description={`Permanently delete the enquiry from "${deleteTarget?.name || ''}"?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!token || !deleteTarget) return;
          await adminApi.deleteEnquiry(token, deleteTarget.id);
          await onReload();
          if (selectedId === deleteTarget.id) setSelectedId(null);
          setDeleteTarget(null);
          showToast('Enquiry deleted.');
        }}
      />
    </div>
  );
}
