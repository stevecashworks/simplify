'use client';

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { ProjectCard } from '../components/ProjectCard';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSeo } from '../lib/seo';

export function WorkPage() {
  const { projects, settings, loading, error, refresh } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');

  usePageSeo({
    title: `Selected Work — ${settings?.brandName || 'Simplify.dev'}`,
    description:
      'Explore software showcase projects by Simplify.dev across web, fintech, SaaS, alongside mobile app and blockchain/Web3 engineering capabilities.',
    ogImage: settings?.seo.ogImage,
  });

  const categories = useMemo(() => {
    const unique = new Set<string>();
    projects.forEach((p) => unique.add(p.category));
    return ['all', ...Array.from(unique)];
  }, [projects]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((p) => {
      const catOk = selectedCategory === 'all' || p.category === selectedCategory;
      const searchOk =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.shortDescription.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.technologies.some((t) => t.toLowerCase().includes(query));
      return catOk && searchOk;
    });
  }, [projects, selectedCategory, search]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <AnimateOnScroll animation="fade-up" threshold={0} className="max-w-2xl">
        <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
          Portfolio Showcase
        </p>
        <h1
          className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Selected work
        </h1>
        <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Featured showcase builds designed and engineered by Simplify.dev across web platforms,
          fintech, and SaaS—alongside custom delivery for mobile apps and blockchain/Web3 systems.
          Each case study outlines the problem context, product solution, and engineering highlights.
        </p>
      </AnimateOnScroll>

      {/* Filters */}
      <div className="mt-10 flex flex-col gap-4 border-y py-5 md:flex-row md:items-center md:justify-between" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className="whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  border: active ? '1px solid transparent' : '1px solid var(--border-subtle)',
                }}
              >
                {cat === 'all' ? 'All Projects' : cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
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
            aria-label="Search projects"
            className="w-full rounded-md border py-2 pl-9 pr-3 text-sm outline-none transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-[4/3] animate-pulse rounded-xl"
              style={{ backgroundColor: 'var(--bg-surface)' }}
            />
          ))}
        </div>
      ) : error ? (
        <div
          className="mt-12 rounded-xl border p-10 text-center"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-4 rounded-md px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="mt-12 rounded-xl border p-12 text-center"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <p className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>
            No matching projects found
          </p>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            Try clearing your search or selecting a different category.
          </p>
          {(search || selectedCategory !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('all');
              }}
              className="mt-5 rounded-md border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2">
          {filtered.map((project, index) => {
            const isWide = selectedCategory === 'all' && !search && index === 0 && filtered.length >= 3;
            return (
              <AnimateOnScroll
                key={project.id}
                animation="fade-up"
                delay={Math.min(index, 5) * 80}
                className={isWide ? 'h-full md:col-span-2' : 'h-full'}
              >
                <ProjectCard project={project} wide={isWide} />
              </AnimateOnScroll>
            );
          })}
        </div>
      )}
    </div>
  );
}
