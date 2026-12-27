'use client';

import {
  Briefcase,
  ExternalLink,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ThemeSelector } from '../../components/ThemeSelector';
import { useAuth } from '../../context/AuthContext';

export type AdminSection =
  | 'overview'
  | 'projects'
  | 'services'
  | 'homepage'
  | 'about'
  | 'process'
  | 'enquiries'
  | 'media'
  | 'seo'
  | 'settings'
  | 'account';

interface NavEntry {
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'homepage', label: 'Homepage', icon: Home },
  { id: 'about', label: 'About', icon: User },
  { id: 'process', label: 'Process', icon: ListOrdered },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'media', label: 'Media Library', icon: ImageIcon },
  { id: 'seo', label: 'SEO Settings', icon: Search },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'account', label: 'Account Settings', icon: Shield },
];

export function AdminLayout({
  activeSection,
  onSelectSection,
  unreadCount = 0,
  children,
}: {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  unreadCount?: number;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Overview';

  function handleNav(id: AdminSection) {
    onSelectSection(id);
    setSidebarOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div
        className="flex h-16 items-center justify-between border-b px-5"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-base font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Simplify.dev
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="rounded p-1 lg:hidden"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className="flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className="h-4 w-4 shrink-0"
                  style={{ color: active ? 'var(--accent-text)' : 'var(--text-muted)' }}
                  aria-hidden="true"
                />
                {item.label}
              </span>
              {item.id === 'enquiries' && unreadCount > 0 && (
                <span
                  className="font-mono text-[11px] font-semibold tabular-nums"
                  style={{ color: 'var(--accent-text)' }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div
        className="border-t p-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="mb-3 truncate">
          <p className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {user?.name || 'Administrator'}
          </p>
          <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
            {user?.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-colors"
          style={{
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="flex min-h-screen"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="sticky top-0 hidden h-screen w-64 shrink-0 border-r lg:block"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
            onClick={() => setSidebarOpen(false)}
          />
          <aside
            className="relative z-10 h-full w-64 border-r"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 sm:px-7"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 90%, transparent)',
            borderColor: 'var(--border-subtle)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate text-sm">
              <span style={{ color: 'var(--text-muted)' }}>Admin</span>
              <span className="mx-2" style={{ color: 'var(--text-muted)' }}>
                /
              </span>
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {currentLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSelector scope="admin" compact />
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-xs font-medium transition-colors"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              View Site
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
