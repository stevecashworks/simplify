'use client';

import { ArrowUpRight, CheckCircle2, Mail, Send } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AnimateOnScroll } from '../components/AnimateOnScroll';
import { useSiteData } from '../context/SiteDataContext';
import { publicApi } from '../lib/api';
import { safeHref, usePageSeo } from '../lib/seo';

const PROJECT_TYPES = [
  'Business Website',
  'Custom Web Application',
  'Mobile App',
  'Blockchain / Web3',
  'SaaS Platform',
  'Workflow Automation',
  'Product Redesign',
  'Other',
];

const BUDGET_RANGES = [
  'Prefer to discuss',
  'Under $2,500',
  '$2,500 – $7,500',
  '$7,500 – $15,000',
  '$15,000+',
];

export function ContactPage() {
  const { settings } = useSiteData();
  const searchParams = useSearchParams();
  const initialType = searchParams?.get('type') || 'Business Website';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState(
    PROJECT_TYPES.includes(initialType) ? initialType : initialType || 'Business Website'
  );
  const [budgetRange, setBudgetRange] = useState('Prefer to discuss');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  usePageSeo({
    title: `Start a Project — ${settings?.brandName || 'Simplify.dev'}`,
    description:
      'Discuss your next business website, web application, mobile app, SaaS platform, or blockchain project with Simplify.dev.',
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please share a brief description of your project (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitEnquiry({
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        projectType: projectType.trim(),
        budgetRange: budgetRange === 'Prefer to discuss' ? '' : budgetRange,
        message: message.trim(),
        website,
      });
      setSubmittedMessage(
        res.message || 'Your enquiry has been saved for review by Stephen Chigbu.'
      );
      setName('');
      setEmail('');
      setCompany('');
      setMessage('');
      setBudgetRange('Prefer to discuss');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit your enquiry right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <AnimateOnScroll animation="fade-up" threshold={0} className="lg:col-span-5">
          <p className="text-xs font-medium tracking-wide" style={{ color: 'var(--accent-text)' }}>
            Contact
          </p>
          <h1
            className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Start a project
          </h1>
          <p className="mt-4 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Share what you are looking to build, improve, or automate. Your enquiry is stored
            directly inside the Simplify.dev dashboard so Stephen Chigbu can review it promptly.
          </p>

          <div
            className="mt-10 space-y-5 border-t pt-8 text-sm"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {settings?.contactEmail && (
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Direct Email
                </p>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="mt-1.5 inline-flex items-center gap-2 font-medium transition-opacity hover:opacity-80"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Mail className="h-4 w-4" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
                  {settings.contactEmail}
                </a>
              </div>
            )}

            {settings?.contactLocationNote && (
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Availability
                </p>
                <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {settings.contactLocationNote}
                </p>
              </div>
            )}

            {settings?.socialLinks && settings.socialLinks.length > 0 && (
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Profiles
                </p>
                <ul className="mt-2 space-y-1.5">
                  {settings.socialLinks.map((link) => {
                    const href = safeHref(link.url);
                    if (!href) return null;
                    return (
                      <li key={link.id}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium transition-opacity hover:opacity-80"
                          style={{ color: 'var(--accent-text)' }}
                        >
                          {link.label || link.platform}
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </AnimateOnScroll>

        <AnimateOnScroll animation="fade-up" delay={100} threshold={0} className="lg:col-span-7">
          {submittedMessage ? (
            <div
              className="rounded-xl border p-8 sm:p-10"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <CheckCircle2 className="h-8 w-8" style={{ color: 'var(--success)' }} aria-hidden="true" />
              <h2
                className="mt-4 font-display text-2xl font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                Enquiry received
              </h2>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {submittedMessage}
              </p>
              <button
                type="button"
                onClick={() => setSubmittedMessage(null)}
                className="mt-6 rounded-md border px-4 py-2 text-sm font-medium"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                Send another enquiry
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-5 rounded-xl border p-6 sm:p-9"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              {error && (
                <div
                  role="alert"
                  className="rounded-md border px-4 py-3 text-sm"
                  style={{
                    borderColor: 'var(--danger)',
                    backgroundColor: 'var(--danger-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {error}
                </div>
              )}

              {/* Honeypot field hidden from human users */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="enquiry-website">Website</label>
                <input
                  id="enquiry-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enq-name"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Full name *
                  </label>
                  <input
                    id="enq-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-md border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="enq-email"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Email address *
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1.5 w-full rounded-md border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enq-company"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Company / organization (optional)
                  </label>
                  <input
                    id="enq-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company name"
                    className="mt-1.5 w-full rounded-md border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="enq-type"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Project type *
                  </label>
                  <select
                    id="enq-type"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="mt-1.5 w-full rounded-md border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {!PROJECT_TYPES.includes(projectType) && (
                      <option value={projectType}>{projectType}</option>
                    )}
                    {PROJECT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="enq-budget"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Budget range (optional)
                </label>
                <select
                  id="enq-budget"
                  value={budgetRange}
                  onChange={(e) => setBudgetRange(e.target.value)}
                  className="mt-1.5 w-full rounded-md border px-3.5 py-2.5 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {BUDGET_RANGES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="enq-message"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Project details *
                </label>
                <textarea
                  id="enq-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Briefly describe your goals, key features, or any timeline you have in mind."
                  className="mt-1.5 w-full resize-y rounded-md border px-3.5 py-2.5 text-sm leading-relaxed outline-none"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="flex flex-col items-start justify-between gap-3 pt-2 sm:flex-row sm:items-center">
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Your submission is stored securely in the studio inbox.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-md px-6 py-2.5 text-sm font-semibold transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
              </div>
            </form>
          )}
        </AnimateOnScroll>
      </div>
    </div>
  );
}
