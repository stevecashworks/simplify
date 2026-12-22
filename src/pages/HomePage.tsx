import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { HeroVisual } from '../components/HeroVisual';
import { ProjectCard } from '../components/ProjectCard';
import { RichTextView } from '../components/RichTextView';
import { SmartImage } from '../components/SmartImage';
import { useSiteData } from '../context/SiteDataContext';
import { DynamicIcon } from '../lib/icons';
import { usePageSeo } from '../lib/seo';

export function HomePage() {
  const { settings, homepage, about, services, processSteps, projects, loading, error, refresh } =
    useSiteData();

  usePageSeo({
    title:
      settings?.seo.homepageTitle ||
      settings?.seo.defaultTitle ||
      'Simplify.dev — Software Engineered to Move Businesses Forward',
    description: settings?.seo.homepageDescription || settings?.seo.defaultDescription,
    ogImage: settings?.seo.ogImage,
  });

  if (loading && !homepage) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="h-12 w-4/5 animate-pulse rounded-md" style={{ backgroundColor: 'var(--bg-surface)' }} />
            <div className="h-12 w-3/5 animate-pulse rounded-md" style={{ backgroundColor: 'var(--bg-surface)' }} />
            <div className="h-5 w-full max-w-lg animate-pulse rounded-md" style={{ backgroundColor: 'var(--bg-surface)' }} />
          </div>
          <div className="h-80 animate-pulse rounded-xl lg:col-span-5" style={{ backgroundColor: 'var(--bg-surface)' }} />
        </div>
      </div>
    );
  }

  if (error && !homepage) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center sm:px-8">
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Unable to load studio content
        </h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          className="mt-6 rounded-md px-5 py-2.5 text-sm font-medium"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          Try again
        </button>
      </div>
    );
  }

  const featuredProjects = projects.filter((p) => p.featured);
  const displayProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section className="relative border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <AnimateOnScroll animation="fade-up" duration={600} threshold={0} className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
                {settings?.brandName || 'Simplify.dev'} · {about?.founderName || 'Stephen Chigbu'}
              </p>
              <h1
                className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.6rem)] font-bold leading-[1.08] tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {homepage?.heroHeadline || 'We engineer digital products that move businesses forward.'}
              </h1>
              <p
                className="mt-5 max-w-xl text-base leading-relaxed sm:text-lg"
                style={{ color: 'var(--text-secondary)' }}
              >
                {homepage?.heroSupportingText ||
                  'From business websites to powerful web applications and SaaS platforms, we turn complex ideas into thoughtful, functional software.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to={homepage?.primaryCtaLink || '/work'}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-md px-6 py-3 text-sm font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  {homepage?.primaryCtaLabel || 'Explore Our Work'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={homepage?.secondaryCtaLink || '/contact'}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border px-6 py-3 text-sm font-semibold transition-colors"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {homepage?.secondaryCtaLabel || 'Start a Project'}
                </Link>
              </div>
            </AnimateOnScroll>

            <AnimateOnScroll animation="zoom-in" delay={120} duration={650} threshold={0} className="lg:col-span-5">
              <HeroVisual style={homepage?.heroVisualStyle || 'architecture'} />
            </AnimateOnScroll>
          </div>
        </div>
      </section>

      {/* Selected Work */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <AnimateOnScroll animation="fade-up">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2
                className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {homepage?.workSectionHeading || 'Selected work'}
              </h2>
              {homepage?.workSectionDescription && (
                <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {homepage.workSectionDescription}
                </p>
              )}
            </div>
            <Link
              to="/work"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold transition-opacity hover:opacity-80"
              style={{ color: 'var(--accent-text)' }}
            >
              View All Projects
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </AnimateOnScroll>

        {displayProjects.length === 0 ? (
          <div
            className="mt-12 rounded-xl border p-12 text-center"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-muted)',
            }}
          >
            Published projects will appear here once added from the studio dashboard.
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2">
            {displayProjects.map((project, index) => {
              const isWide = index === 0 && displayProjects.length >= 3;
              return (
                <AnimateOnScroll
                  key={project.id}
                  animation="fade-up"
                  delay={index * 90}
                  className={isWide ? 'h-full md:col-span-2' : 'h-full'}
                >
                  <ProjectCard project={project} wide={isWide} />
                </AnimateOnScroll>
              );
            })}
          </div>
        )}
      </section>

      {/* Services */}
      <section
        className="border-y"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <AnimateOnScroll animation="fade-up">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2
                  className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {homepage?.servicesSectionHeading || 'Capabilities'}
                </h2>
                {homepage?.servicesSectionDescription && (
                  <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {homepage.servicesSectionDescription}
                  </p>
                )}
              </div>
              <Link
                to="/services"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold transition-opacity hover:opacity-80"
                style={{ color: 'var(--accent-text)' }}
              >
                All Services
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </AnimateOnScroll>

          <div
            className="mt-12 divide-y border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {services.map((service, idx) => (
              <AnimateOnScroll
                key={service.id}
                animation="fade-up"
                delay={idx * 70}
              >
                <div
                  className="grid grid-cols-1 gap-5 py-8 md:grid-cols-12 md:items-start"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="flex items-center gap-4 md:col-span-5">
                    <span
                      className="font-mono text-xs tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      <DynamicIcon name={service.icon} className="h-4 w-4" />
                    </div>
                    <h3
                      className="font-display text-lg font-semibold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {service.title}
                    </h3>
                  </div>

                  <div className="md:col-span-5">
                    <p className="text-sm leading-relaxed sm:text-[15px]" style={{ color: 'var(--text-secondary)' }}>
                      {service.description}
                    </p>
                  </div>

                  <div className="flex md:col-span-2 md:justify-end">
                    <Link
                      to={service.ctaLink || '/contact'}
                      className="inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium transition-opacity hover:opacity-80"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      {service.ctaLabel || 'Inquire'}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </AnimateOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      {about && (
        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <AnimateOnScroll animation="fade-up" className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--text-muted)' }}>
                {homepage?.aboutSectionHeading || 'About the studio'}
              </p>
              <h2
                className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {about.introHeading}
              </h2>
              <p className="mt-4 text-sm font-medium" style={{ color: 'var(--accent-text)' }}>
                {about.founderName} · {about.roleTitle}
              </p>
              {about.profileImage && (
                <SmartImage
                  src={about.profileImage}
                  alt={about.profileImageAlt || about.founderName}
                  fallbackTitle={about.founderName}
                  className="mt-6 aspect-[4/3] max-w-sm rounded-xl border"
                  imgClassName="h-full w-full object-cover"
                />
              )}
            </AnimateOnScroll>

            <AnimateOnScroll animation="fade-up" delay={100} className="lg:col-span-7">
              <RichTextView content={about.biography} className="text-base" />

              {about.focusAreas.length > 0 && (
                <div
                  className="mt-8 grid grid-cols-1 gap-3 border-t pt-7 sm:grid-cols-2"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  {about.focusAreas.map((area, i) => (
                    <div
                      key={i}
                      className="text-sm leading-snug"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span className="mr-2 font-mono text-xs" style={{ color: 'var(--accent-text)' }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {area}
                    </div>
                  ))}
                </div>
              )}

              <Link
                to="/about"
                className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold transition-opacity hover:opacity-80"
                style={{ color: 'var(--accent-text)' }}
              >
                More about Simplify.dev
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </AnimateOnScroll>
          </div>
        </section>
      )}

      {/* Process */}
      {processSteps.length > 0 && (
        <section
          className="border-t"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
            <AnimateOnScroll animation="fade-up" className="max-w-2xl">
              <h2
                className="font-display text-3xl font-bold tracking-tight sm:text-4xl"
                style={{ color: 'var(--text-primary)' }}
              >
                {homepage?.processSectionHeading || 'How we work'}
              </h2>
              {homepage?.processSectionDescription && (
                <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {homepage.processSectionDescription}
                </p>
              )}
            </AnimateOnScroll>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {processSteps.map((step, i) => (
                <AnimateOnScroll
                  key={step.id}
                  animation="fade-up"
                  delay={i * 75}
                >
                  <div
                    className="flex flex-col border-t pt-5"
                    style={{ borderColor: 'var(--border-strong)' }}
                  >
                    <span
                      className="font-mono text-xs tabular-nums"
                      style={{ color: 'var(--accent-text)' }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3
                      className="mt-3 font-display text-lg font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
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
        </section>
      )}

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <AnimateOnScroll animation="zoom-in">
          <div
            className="rounded-2xl border px-6 py-14 text-center sm:px-12 sm:py-20"
            style={{
              borderColor: 'var(--border-subtle)',
              background:
                'radial-gradient(circle at 50% 0%, var(--accent-soft), transparent 65%), var(--bg-surface)',
            }}
          >
            <h2
              className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {homepage?.contactCtaHeading || "Have an idea worth building? Let's make it work."}
            </h2>
            {homepage?.contactCtaDescription && (
              <p
                className="mx-auto mt-4 max-w-xl text-base leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                {homepage.contactCtaDescription}
              </p>
            )}
            <div className="mt-8">
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-md px-7 py-3.5 text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
              >
                {homepage?.contactCtaButtonLabel || 'Start a Project'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </AnimateOnScroll>
      </section>
    </div>
  );
}
