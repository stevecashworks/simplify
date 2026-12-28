'use client';

import { ArrowUpRight, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useSiteData } from '../context/SiteDataContext';
import { safeHref } from '../lib/seo';
import { ThemeSelector } from './ThemeSelector';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { settings, services } = useSiteData();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname() || '/';

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const brandName = settings?.brandName || 'Simplify.dev';
  const navVis = settings?.navVisibility || {
    work: true,
    services: true,
    about: true,
    contact: true,
  };

  const navItems = [
    { label: 'Home', to: '/', show: true },
    { label: 'Work', to: '/work', show: navVis.work },
    { label: 'Services', to: '/services', show: navVis.services },
    { label: 'About', to: '/about', show: navVis.about },
    { label: 'Contact', to: '/contact', show: navVis.contact },
  ].filter((item) => item.show);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const year = new Date().getFullYear();

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <header
        className="sticky top-0 z-40 border-b md:backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 94%, transparent)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight transition-opacity hover:opacity-85"
            style={{ color: 'var(--text-primary)' }}
          >
            {brandName}
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {navItems.map((item) => {
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  className="whitespace-nowrap shrink-0 text-sm font-medium transition-colors"
                  style={{
                    color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeSelector scope="public" compact />
            <Link
              href="/contact"
              className="hidden items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-xs font-semibold transition-colors sm:inline-flex"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              Start a Project
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border md:hidden"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
              }}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div
            className="border-t md:hidden"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-4"
            >
              {navItems.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    className="rounded-md px-3 py-2.5 text-base font-medium transition-colors"
                    style={{
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/contact"
                className="mt-2 inline-flex items-center justify-center rounded-md px-4 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                Start a Project
              </Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer
        className="border-t"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <Link
                href="/"
                className="font-display text-lg font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {brandName}
              </Link>
              <p
                className="mt-3 max-w-sm text-sm leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {settings?.footerDescription ||
                  'Independent software development studio founded by Stephen Chigbu.'}
              </p>
              {settings?.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {settings.contactEmail}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {settings?.contactLocationNote && (
                <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {settings.contactLocationNote}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <h3
                className="text-xs font-semibold tracking-wider"
                style={{ color: 'var(--text-primary)' }}
              >
                Navigation
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                {navItems.map((item) => (
                  <li key={item.to}>
                    <Link href={item.to} className="transition-colors hover:underline">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3
                className="text-xs font-semibold tracking-wider"
                style={{ color: 'var(--text-primary)' }}
              >
                Services
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                {services.slice(0, 4).map((service) => (
                  <li key={service.id}>
                    <Link href="/services" className="transition-colors hover:underline">
                      {service.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3
                className="text-xs font-semibold tracking-wider"
                style={{ color: 'var(--text-primary)' }}
              >
                Studio
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                <li>
                  <Link href="/privacy" className="transition-colors hover:underline">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition-colors hover:underline">
                    Terms of Service
                  </Link>
                </li>
                {settings?.socialLinks?.map((social) => {
                  const href = safeHref(social.url);
                  if (!href) return null;
                  return (
                    <li key={social.id}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 transition-colors hover:underline"
                      >
                        {social.label || social.platform}
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div
            className="mt-12 flex flex-col items-start justify-between gap-4 border-t pt-6 text-xs sm:flex-row sm:items-center"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            <p>
              © {year} {settings?.copyrightName || brandName}. All rights reserved.
            </p>
            <p className="font-normal">
              Founded by Stephen Chigbu ·{' '}
              <Link href="/admin" className="underline-offset-4 hover:underline">
                Studio Admin
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
