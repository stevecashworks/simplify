'use client';

import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Info,
  Maximize2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { HoverVideoMedia } from '../components/HoverVideoMedia';
import { ProjectCard } from '../components/ProjectCard';
import { RichTextView } from '../components/RichTextView';
import { useSiteData } from '../context/SiteDataContext';
import { publicApi } from '../lib/api';
import { DynamicIcon } from '../lib/icons';
import { safeHref, usePageSeo } from '../lib/seo';
import type { Project } from '../types';

export function ProjectDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === 'string' ? params.slug : Array.isArray(params?.slug) ? params.slug[0] : '';
  const { settings } = useSiteData();
  const [project, setProject] = useState<Project | null>(null);
  const [related, setRelated] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) return;
      setLoading(true);
      setNotFound(false);
      setLightboxIndex(null);
      try {
        const res = await publicApi.getProjectBySlug(slug);
        if (!active) return;
        setProject(res.project);
        setRelated(res.related);
      } catch {
        if (!active) return;
        setProject(null);
        setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  usePageSeo({
    title: project?.seoTitle || (project ? `${project.title} | ${settings?.brandName || 'Simplify.dev'}` : 'Project | Simplify.dev'),
    description: project?.seoDescription || project?.shortDescription,
    ogImage: project?.socialImage || project?.coverImage,
  });

  useEffect(() => {
    if (lightboxIndex === null || !project) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % project!.gallery.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + project!.gallery.length) % project!.gallery.length
        );
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, project]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
        <div className="h-5 w-28 animate-pulse rounded" style={{ backgroundColor: 'var(--bg-surface)' }} />
        <div className="mt-6 h-12 w-3/4 animate-pulse rounded" style={{ backgroundColor: 'var(--bg-surface)' }} />
        <div className="mt-10 aspect-[16/9] animate-pulse rounded-xl" style={{ backgroundColor: 'var(--bg-surface)' }} />
      </div>
    );
  }

  if (notFound || !project) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-28 text-center sm:px-8">
        <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Project not found
        </h1>
        <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          This case study may have been unpublished, renamed, or removed.
        </p>
        <Link
          href="/work"
          className="mt-7 inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Selected Work
        </Link>
      </div>
    );
  }

  const demoHref = safeHref(project.liveDemoUrl);
  const sourceHref = safeHref(project.sourceCodeUrl);
  const gallery = [...(project.gallery || [])].sort((a, b) => a.order - b.order);

  return (
    <div>
      {/* A. Project Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-14 pt-12 sm:px-8 sm:pt-16">
        <Link
          href="/work"
          className="inline-flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80"
          style={{ color: 'var(--text-muted)' }}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Work
        </Link>

        <div className="mt-7 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            <span>{project.category}</span>
            {project.attribution && (
              <>
                <span aria-hidden="true">·</span>
                <span>{project.attribution}</span>
              </>
            )}
          </div>

          <h1
            className="mt-3 font-display text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.1] tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {project.title}
          </h1>

          <p className="mt-5 max-w-3xl text-lg leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {project.shortDescription}
          </p>

          {(demoHref || sourceHref) && (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {demoHref && (
                <a
                  href={demoHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition-colors"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  Live Demo
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {sourceHref && (
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold transition-colors"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Code2 className="h-4 w-4" aria-hidden="true" />
                  Source Code
                </a>
              )}
            </div>
          )}
        </div>

        {/* Cover Image */}
        <AnimateOnScroll animation="zoom-in" delay={100} threshold={0}>
          <div
            className="mt-10 overflow-hidden rounded-2xl border"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <HoverVideoMedia
              imageSrc={project.coverImage}
              videoSrc={project.coverVideo}
              alt={project.coverAlt || project.title}
              fallbackTitle={project.title}
              loading="eager"
              playbackRate={0.6}
              className="aspect-[16/9] w-full"
            />
          </div>
        </AnimateOnScroll>

        {/* Honest Disclaimer Banner when present */}
        {project.disclaimer && (
          <div
            className="mt-6 flex items-start gap-3 rounded-lg border px-4 py-3.5 text-sm leading-relaxed"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
            }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
            <span>{project.disclaimer}</span>
          </div>
        )}
      </section>

      {/* B. Overview + G. Technology Stack */}
      <section className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12">
          <AnimateOnScroll animation="fade-up" className="lg:col-span-8">
            <h2
              className="font-display text-2xl font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Overview
            </h2>
            <div className="mt-4">
              <RichTextView content={project.overview || project.shortDescription} />
            </div>
          </AnimateOnScroll>

          {project.technologies.length > 0 && (
            <AnimateOnScroll animation="fade-up" delay={100} className="lg:col-span-4">
              <h2
                className="text-xs font-semibold tracking-wider"
                style={{ color: 'var(--text-muted)' }}
              >
                Technology Stack
              </h2>
              <ul
                className="mt-4 divide-y border-y"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {project.technologies.map((tech, idx) => (
                  <li
                    key={idx}
                    className="py-2.5 text-sm font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </AnimateOnScroll>
          )}
        </div>
      </section>

      {/* C. The Problem & D. The Solution */}
      {(project.problem || project.solution) && (
        <section
          className="border-y"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 md:grid-cols-2">
            {project.problem && (
              <AnimateOnScroll animation="fade-up">
                <h2
                  className="font-display text-2xl font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  The Problem
                </h2>
                <div className="mt-4">
                  <RichTextView content={project.problem} />
                </div>
              </AnimateOnScroll>
            )}

            {project.solution && (
              <AnimateOnScroll animation="fade-up" delay={100}>
                <h2
                  className="font-display text-2xl font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  The Solution
                </h2>
                <div className="mt-4">
                  <RichTextView content={project.solution} />
                </div>
              </AnimateOnScroll>
            )}
          </div>
        </section>
      )}

      {/* E. Key Features */}
      {project.features.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <AnimateOnScroll animation="fade-up">
            <h2
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Key features
            </h2>
          </AnimateOnScroll>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {project.features.map((feat, idx) => (
              <AnimateOnScroll key={feat.id} animation="fade-up" delay={Math.min(idx, 5) * 65} className="h-full">
                <div
                  className="h-full rounded-xl border p-6"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-canvas)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <DynamicIcon name={feat.icon} className="h-4 w-4" />
                  </div>
                  <h3
                    className="mt-4 font-display text-base font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {feat.title}
                  </h3>
                  {feat.description && (
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {feat.description}
                    </p>
                  )}
                </div>
              </AnimateOnScroll>
            ))}
          </div>
        </section>
      )}

      {/* F. Screenshots / Visual Showcase */}
      {gallery.length > 0 && (
        <section
          className="border-y"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <AnimateOnScroll animation="fade-up">
              <h2
                className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Visual showcase
              </h2>
            </AnimateOnScroll>

            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2">
              {gallery.map((item, idx) => {
                const spanTwo = gallery.length === 1 || (idx === 0 && gallery.length === 3);
                return (
                  <AnimateOnScroll
                    key={item.id}
                    animation="fade-up"
                    delay={Math.min(idx, 3) * 80}
                    className={spanTwo ? 'md:col-span-2' : ''}
                  >
                    <figure
                      className="group overflow-hidden rounded-xl border"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-canvas)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        aria-label={`Expand image: ${item.caption || item.alt}`}
                        className="relative block w-full cursor-zoom-in text-left"
                      >
                        <HoverVideoMedia
                          imageSrc={item.url}
                          videoSrc={item.videoUrl}
                          alt={item.alt || item.caption || project.title}
                          fallbackTitle={item.caption || project.title}
                          playbackRate={0.6}
                          className="aspect-[16/10] w-full"
                          imgClassName="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                        <span
                          className="absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-md border opacity-85 transition-opacity group-hover:opacity-100"
                          style={{
                            backgroundColor: 'rgba(9, 9, 11, 0.72)',
                            borderColor: 'rgba(255, 255, 255, 0.16)',
                            color: '#ffffff',
                          }}
                        >
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      {item.caption && (
                        <figcaption
                          className="border-t px-4 py-3 text-xs leading-relaxed"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  </AnimateOnScroll>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* H. Engineering Highlights & I. Outcome */}
      {(project.engineeringHighlights.length > 0 || project.outcome) && (
        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12">
          {project.engineeringHighlights.length > 0 && (
            <AnimateOnScroll animation="fade-up" className="lg:col-span-7">
              <h2
                className="font-display text-2xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Engineering highlights
              </h2>
              <ul className="mt-6 space-y-4">
                {project.engineeringHighlights.map((highlight, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 border-b pb-4 text-sm leading-relaxed"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <span className="mt-0.5 font-mono text-xs tabular-nums" style={{ color: 'var(--accent-text)' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </AnimateOnScroll>
          )}

          {project.outcome && (
            <AnimateOnScroll
              animation="fade-up"
              delay={100}
              className={project.engineeringHighlights.length > 0 ? 'lg:col-span-5' : 'lg:col-span-8'}
            >
              <h2
                className="font-display text-2xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                Outcome
              </h2>
              <div className="mt-4">
                <RichTextView content={project.outcome} />
              </div>
            </AnimateOnScroll>
          )}
        </section>
      )}

      {/* J. Related Projects */}
      {related.length > 0 && (
        <section
          className="border-t"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <AnimateOnScroll animation="fade-up">
              <h2
                className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Related projects
              </h2>
            </AnimateOnScroll>
            <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-2">
              {related.slice(0, 2).map((item, idx) => (
                <AnimateOnScroll key={item.id} animation="fade-up" delay={idx * 90} className="h-full">
                  <ProjectCard project={item} />
                </AnimateOnScroll>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* K. CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <AnimateOnScroll animation="zoom-in">
          <div
            className="flex flex-col items-start justify-between gap-6 rounded-2xl border p-8 sm:flex-row sm:items-center sm:p-12"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div>
              <h2
                className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                Need a solution like this for your business?
              </h2>
              <p className="mt-2 text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
                Share your requirements and let us explore the right architecture together.
              </p>
            </div>
            <Link
              href={`/contact?type=${encodeURIComponent(project.category)}`}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-6 py-3 text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Let&apos;s Discuss Your Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </AnimateOnScroll>
      </section>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && gallery[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image showcase viewer"
          className="fixed inset-0 z-[110] flex flex-col items-center justify-center p-4 sm:p-8"
          style={{ backgroundColor: 'rgba(5, 5, 8, 0.94)' }}
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close image viewer"
            className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border text-white transition-opacity hover:opacity-100 opacity-80"
            style={{ borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.4)' }}
          >
            <X className="h-5 w-5" />
          </button>

          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex - 1 + gallery.length) % gallery.length);
                }}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border text-white transition-opacity hover:opacity-100 opacity-80"
                style={{ borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.4)' }}
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((lightboxIndex + 1) % gallery.length);
                }}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full border text-white transition-opacity hover:opacity-100 opacity-80"
                style={{ borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(0,0,0,0.4)' }}
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <div
            className="max-h-[82vh] w-full max-w-5xl"
            onClick={(e) => e.stopPropagation()}
          >
            {gallery[lightboxIndex].videoUrl ? (
              <video
                src={gallery[lightboxIndex].videoUrl}
                poster={gallery[lightboxIndex].url}
                controls
                muted
                loop
                playsInline
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = 0.6;
                }}
                className="mx-auto max-h-[75vh] w-auto rounded-lg object-contain"
              />
            ) : (
              <img
                src={gallery[lightboxIndex].url}
                alt={gallery[lightboxIndex].alt || gallery[lightboxIndex].caption}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-[75vh] w-auto rounded-lg object-contain"
              />
            )}
            <div className="mt-4 flex items-center justify-between gap-4 text-xs text-zinc-300">
              <p>{gallery[lightboxIndex].caption}</p>
              <span className="shrink-0 font-mono tabular-nums text-zinc-400">
                {lightboxIndex + 1} / {gallery.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
