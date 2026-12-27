'use client';

import { Plus, Save, Shield, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../lib/api';
import type { ThemeId, WebsiteSettings } from '../../types';
import { AdminMediaModal } from './AdminMediaModal';

const inputStyle = {
  backgroundColor: 'var(--bg-canvas)',
  borderColor: 'var(--border-strong)',
  color: 'var(--text-primary)',
};

export function AdminSeoView({
  settings,
  onReload,
}: {
  settings: WebsiteSettings | null;
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState<WebsiteSettings | null>(settings);
  const [saving, setSaving] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  if (!form) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || !form) return;
    setSaving(true);
    try {
      await adminApi.updateSettings(token, form);
      await onReload();
      showToast('SEO settings updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">SEO settings</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Configure default titles, descriptions, canonical URLs, and Open Graph previews.
            Dynamic sitemap.xml and robots.txt are served automatically.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save SEO'}
        </button>
      </div>

      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Default site title
          </label>
          <input
            type="text"
            value={form.seo.defaultTitle}
            onChange={(e) => setForm({ ...form, seo: { ...form.seo, defaultTitle: e.target.value } })}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Default meta description
          </label>
          <textarea
            rows={2}
            value={form.seo.defaultDescription}
            onChange={(e) =>
              setForm({ ...form, seo: { ...form.seo, defaultDescription: e.target.value } })
            }
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Homepage SEO title
            </label>
            <input
              type="text"
              value={form.seo.homepageTitle}
              onChange={(e) =>
                setForm({ ...form, seo: { ...form.seo, homepageTitle: e.target.value } })
              }
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Canonical base URL (optional)
            </label>
            <input
              type="text"
              placeholder="https://simplify.dev"
              value={form.seo.canonicalBaseUrl}
              onChange={(e) =>
                setForm({ ...form, seo: { ...form.seo, canonicalBaseUrl: e.target.value } })
              }
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Homepage meta description
          </label>
          <textarea
            rows={2}
            value={form.seo.homepageDescription}
            onChange={(e) =>
              setForm({ ...form, seo: { ...form.seo, homepageDescription: e.target.value } })
            }
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Default Open Graph image
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              type="text"
              value={form.seo.ogImage}
              onChange={(e) => setForm({ ...form, seo: { ...form.seo, ogImage: e.target.value } })}
              className="flex-1 rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setMediaOpen(true)}
              className="rounded-md border px-3.5 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Pick Image
            </button>
          </div>
        </div>
      </section>

      <AdminMediaModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(asset) => setForm({ ...form, seo: { ...form.seo, ogImage: asset.url } })}
      />
    </form>
  );
}

export function AdminWebsiteSettingsView({
  settings,
  onReload,
}: {
  settings: WebsiteSettings | null;
  onReload: () => Promise<void>;
}) {
  const { token } = useAuth();
  const { showToast } = useToast();
  const { adminTheme, setAdminTheme } = useTheme();
  const [form, setForm] = useState<WebsiteSettings | null>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  if (!form) return null;

  function toggleThemeAvailability(id: ThemeId) {
    if (!form) return;
    const exists = form.availableThemes.includes(id);
    if (exists && form.availableThemes.length <= 1) return;
    const next = exists
      ? form.availableThemes.filter((t) => t !== id)
      : [...form.availableThemes, id];
    const nextDefault = next.includes(form.defaultTheme) ? form.defaultTheme : next[0];
    setForm({ ...form, availableThemes: next, defaultTheme: nextDefault });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token || !form) return;
    setSaving(true);
    try {
      await adminApi.updateSettings(token, form);
      await onReload();
      showToast('Website settings saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Website settings
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            Configure brand identity, public contact details, social links, theme defaults, and
            legal pages.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex shrink-0 items-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Brand & Contact */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Brand & contact details</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Brand name
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Copyright name
            </label>
            <input
              type="text"
              value={form.copyrightName}
              onChange={(e) => setForm({ ...form, copyrightName: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Public contact email (optional)
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              placeholder="hello@yourdomain.com"
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Availability / location note
            </label>
            <input
              type="text"
              value={form.contactLocationNote}
              onChange={(e) => setForm({ ...form, contactLocationNote: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Footer description
            </label>
            <textarea
              rows={2}
              value={form.footerDescription}
              onChange={(e) => setForm({ ...form, footerDescription: e.target.value })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Social Links */}
        <div className="border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Social links</h3>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  socialLinks: [
                    ...form.socialLinks,
                    { id: `soc-${Date.now()}`, platform: 'GitHub', label: 'GitHub', url: '' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Link
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {form.socialLinks.length === 0 && (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                No social links configured yet.
              </p>
            )}
            {form.socialLinks.map((link, idx) => (
              <div key={link.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Label (e.g. GitHub)"
                  value={link.label}
                  onChange={(e) => {
                    const copy = [...form.socialLinks];
                    copy[idx] = { ...copy[idx], label: e.target.value, platform: e.target.value };
                    setForm({ ...form, socialLinks: copy });
                  }}
                  className="rounded border px-3 py-1.5 text-xs outline-none sm:col-span-3"
                  style={inputStyle}
                />
                <input
                  type="url"
                  placeholder="https://..."
                  value={link.url}
                  onChange={(e) => {
                    const copy = [...form.socialLinks];
                    copy[idx] = { ...copy[idx], url: e.target.value };
                    setForm({ ...form, socialLinks: copy });
                  }}
                  className="rounded border px-3 py-1.5 text-xs outline-none sm:col-span-8"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      socialLinks: form.socialLinks.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Remove social link"
                  className="inline-flex items-center justify-center rounded border p-1.5 sm:col-span-1"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Theme & Navigation */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Themes & navigation</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Default visitor theme
            </label>
            <select
              value={form.defaultTheme}
              onChange={(e) => setForm({ ...form, defaultTheme: e.target.value as ThemeId })}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            >
              {form.availableThemes.map((t) => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Your admin dashboard theme
            </label>
            <select
              value={adminTheme}
              onChange={(e) => setAdminTheme(e.target.value as ThemeId)}
              className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
              style={inputStyle}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="slate">Slate</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 text-sm">
          {(['dark', 'light', 'slate'] as ThemeId[]).map((t) => (
            <label key={t} className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.availableThemes.includes(t)}
                onChange={() => toggleThemeAvailability(t)}
                className="h-4 w-4 accent-blue-600"
              />
              Enable {t.charAt(0).toUpperCase() + t.slice(1)} theme
            </label>
          ))}
        </div>

        <div className="border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Navigation links visibility
          </p>
          <div className="mt-2.5 flex flex-wrap gap-5 text-sm">
            {(['work', 'services', 'about', 'contact'] as const).map((key) => (
              <label key={key} className="inline-flex cursor-pointer items-center gap-2 capitalize">
                <input
                  type="checkbox"
                  checked={form.navVisibility[key]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      navVisibility: { ...form.navVisibility, [key]: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-blue-600"
                />
                {key}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Legal Policies */}
      <section
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Legal pages</h2>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Privacy Policy
          </label>
          <textarea
            rows={4}
            value={form.privacyPolicy}
            onChange={(e) => setForm({ ...form, privacyPolicy: e.target.value })}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm leading-relaxed outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Terms of Service
          </label>
          <textarea
            rows={4}
            value={form.termsOfService}
            onChange={(e) => setForm({ ...form, termsOfService: e.target.value })}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm leading-relaxed outline-none"
            style={inputStyle}
          />
        </div>
      </section>
    </form>
  );
}

export function AdminAccountView() {
  const { token, user, updateSession, logout } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await adminApi.changePassword(token, { currentPassword, newPassword });
      updateSession(res.token, res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated. Other active sessions were invalidated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password update failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Account & security
        </h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>
          Manage your administrator credentials and active session.
        </p>
      </div>

      <section
        className="rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold">{user?.name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {user?.email} · Authenticated via server-verified session token
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-5 rounded-md border px-4 py-2 text-xs font-medium"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
        >
          Sign out of current session
        </button>
      </section>

      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-xl border p-6"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="font-display text-base font-semibold">Change password</h2>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Current password
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            New password (min 8 characters)
          </label>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <div>
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Confirm new password
          </label>
          <input
            type="password"
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 w-full rounded-md border px-3.5 py-2 text-sm outline-none"
            style={inputStyle}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
