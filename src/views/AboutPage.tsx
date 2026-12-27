'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { RichTextView } from '../components/RichTextView';
import { SmartImage } from '../components/SmartImage';
import { useSiteData } from '../context/SiteDataContext';
import { usePageSeo } from '../lib/seo';

export function AboutPage() {
  const { about, settings, processSteps } = useSiteData();

  usePageSeo({
    title: `About — ${settings?.brandName || 'Simplify.dev'}`,
    description: `Meet ${about?.founderName || 'Stephen Chigbu'}, founder and software developer behind Simplify.dev.`,
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <AnimateOnScroll animation="fade-up" threshold={0} className="lg:col-span-5">
          <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
            About Simplify.dev
          </p>
          <h1
            className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-[2.75rem] sm:leading-[1.1]"
            style={{ color: 'var(--text-primary)' }}
          >
            {about?.introHeading || 'Independent software studio led by Stephen Chigbu.'}
          </h1>
          <p className="mt-4 text-base font-medium" style={{ color: 'var(--text-secondary)' }}>
            {about?.founderName || 'Stephen Chigbu'}
            {about?.roleTitle ? ` · ${about.roleTitle}` : ''}
          </p>

          {about?.profileImage && (
            <SmartImage
              src={about.profileImage}
              alt={about.profileImageAlt || about.founderName}
              fallbackTitle={about.founderName}
              className="mt-8 aspect-[4/3] w-full max-w-sm rounded-xl border"
            />
          )}
        </AnimateOnScroll>

        <AnimateOnScroll animation="fade-up" delay={100} threshold={0} className="lg:col-span-7">
          <RichTextView content={about?.biography || ''} className="text-base sm:text-[17px]" />

          {about && about.focusAreas.length > 0 && (
            <div className="mt-12 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Primary focus
              </h2>
              <ul className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {about.focusAreas.map((item, idx) => (
                  <li key={idx} className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    <span className="mr-2 font-mono text-xs tabular-nums" style={{ color: 'var(--accent-text)' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {about && about.capabilities.length > 0 && (
            <div className="mt-10 border-t pt-8" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                Capabilities & technologies
              </h2>
              <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                {about.capabilities.map((cap, idx) => (
                  <div
                    key={idx}
                    className="border-b pb-2.5 text-sm font-medium"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  >
                    {cap}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-md px-6 py-3 text-sm font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              Start a Project
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </AnimateOnScroll>
      </div>

      {processSteps.length > 0 && (
        <div className="mt-24 border-t pt-16" style={{ borderColor: 'var(--border-subtle)' }}>
          <AnimateOnScroll animation="fade-up">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: 'var(--text-primary)' }}>
              How projects are delivered
            </h2>
          </AnimateOnScroll>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {processSteps.map((step, i) => (
              <AnimateOnScroll key={step.id} animation="fade-up" delay={i * 75}>
                <div className="border-t pt-4" style={{ borderColor: 'var(--border-strong)' }}>
                  <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--accent-text)' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-2 font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {step.description}
                  </p>
                </div>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
