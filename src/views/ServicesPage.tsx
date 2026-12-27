'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { useSiteData } from '../context/SiteDataContext';
import { DynamicIcon } from '../lib/icons';
import { usePageSeo } from '../lib/seo';

export function ServicesPage() {
  const { services, processSteps, settings } = useSiteData();

  usePageSeo({
    title: `Services — ${settings?.brandName || 'Simplify.dev'}`,
    description:
      'Web platforms, custom web applications, mobile app development (iOS & Android), blockchain/Web3 engineering, SaaS products, and workflow automation by Simplify.dev.',
  });

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <AnimateOnScroll animation="fade-up" threshold={0} className="max-w-2xl">
        <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
          Studio Capabilities
        </p>
        <h1
          className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl"
          style={{ color: 'var(--text-primary)' }}
        >
          Services engineered for real business use
        </h1>
        <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Full-stack software development spanning websites, web applications, mobile apps, SaaS
          products, and blockchain solutions—built to help organizations operate reliably and ship
          dependable digital products.
        </p>
      </AnimateOnScroll>

      <div className="mt-14 divide-y border-y" style={{ borderColor: 'var(--border-subtle)' }}>
        {services.map((service, idx) => (
          <AnimateOnScroll key={service.id} animation="fade-up" delay={idx * 70}>
            <div
              className="grid grid-cols-1 gap-6 py-10 md:grid-cols-12 md:gap-10"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div className="md:col-span-5">
                <div className="flex items-center gap-3.5">
                  <span className="font-mono text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <DynamicIcon name={service.icon} className="h-4 w-4" />
                  </div>
                </div>
                <h2
                  className="mt-4 font-display text-2xl font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {service.title}
                </h2>
              </div>

              <div className="md:col-span-7">
                <p className="text-base font-medium leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {service.description}
                </p>
                {service.details && (
                  <p className="mt-3 text-sm leading-relaxed sm:text-[15px]" style={{ color: 'var(--text-secondary)' }}>
                    {service.details}
                  </p>
                )}
                <Link
                  href={service.ctaLink || '/contact'}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-80"
                  style={{ color: 'var(--accent-text)' }}
                >
                  {service.ctaLabel || 'Start a conversation'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </AnimateOnScroll>
        ))}
      </div>

      {processSteps.length > 0 && (
        <div className="mt-20">
          <AnimateOnScroll animation="fade-up">
            <h2
              className="font-display text-2xl font-bold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Working process
            </h2>
          </AnimateOnScroll>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {processSteps.map((step, i) => (
              <AnimateOnScroll key={step.id} animation="fade-up" delay={i * 75}>
                <div
                  className="border-t pt-5"
                  style={{ borderColor: 'var(--border-strong)' }}
                >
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
