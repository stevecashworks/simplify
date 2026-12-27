'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSiteData } from '../../context/SiteDataContext';
import { useToast } from '../../context/ToastContext';
import { adminApi, ApiError } from '../../lib/api';
import { usePageSeo } from '../../lib/seo';
import type {
  AboutContent,
  AdminOverviewData,
  ContactEnquiry,
  HomepageContent,
  MediaAsset,
  ProcessStep,
  Project,
  Service,
  WebsiteSettings,
} from '../../types';
import { AdminAuthScreen } from './AdminAuthScreen';
import { AdminAboutView, AdminHomepageView, AdminProcessView } from './AdminContentViews';
import { AdminEnquiriesView } from './AdminEnquiriesView';
import { AdminLayout, type AdminSection } from './AdminLayout';
import { AdminMediaView } from './AdminMediaView';
import { AdminOverviewView } from './AdminOverviewView';
import { AdminProjectsView } from './AdminProjectsView';
import { AdminServicesView } from './AdminServicesView';
import { AdminAccountView, AdminSeoView, AdminWebsiteSettingsView } from './AdminSettingsViews';

export default function AdminDashboardPage() {
  const { isAuthenticated, token, logout } = useAuth();
  const { refresh: refreshPublicSite } = useSiteData();
  const { showToast } = useToast();

  usePageSeo({
    title: 'Admin Dashboard — Simplify.dev',
    description: 'Private content management console for Simplify.dev.',
  });

  const [section, setSection] = useState<AdminSection>('overview');
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);

  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [homepage, setHomepage] = useState<HomepageContent | null>(null);
  const [about, setAbout] = useState<AboutContent | null>(null);
  const [processSteps, setProcessSteps] = useState<ProcessStep[]>([]);
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [ov, proj, srv, hp, ab, pr, enq, med, st] = await Promise.all([
        adminApi.getOverview(token),
        adminApi.getProjects(token),
        adminApi.getServices(token),
        adminApi.getHomepage(token),
        adminApi.getAbout(token),
        adminApi.getProcess(token),
        adminApi.getEnquiries(token),
        adminApi.getMedia(token),
        adminApi.getSettings(token),
      ]);
      setOverview(ov);
      setProjects(proj);
      setServices(srv);
      setHomepage(hp);
      setAbout(ab);
      setProcessSteps(pr);
      setEnquiries(enq);
      setMedia(med);
      setSettings(st);
      await refreshPublicSite();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        showToast('Session expired. Please sign in again.', 'error');
        await logout();
      } else {
        showToast('Failed to load studio dashboard data.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [token, logout, refreshPublicSite, showToast]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadAll();
    }
  }, [isAuthenticated, loadAll]);

  if (!isAuthenticated) {
    return <AdminAuthScreen />;
  }

  function handleSelectSection(next: AdminSection) {
    setSection(next);
    setEditingProjectId(null);
    setCreatingProject(false);
  }

  return (
    <AdminLayout
      activeSection={section}
      onSelectSection={handleSelectSection}
      unreadCount={overview?.stats.unreadEnquiries || 0}
    >
      {section === 'overview' && (
        <AdminOverviewView
          data={overview}
          loading={loading}
          onNavigate={handleSelectSection}
          onCreateProject={() => {
            setSection('projects');
            setCreatingProject(true);
            setEditingProjectId(null);
          }}
          onEditProject={(id) => {
            setSection('projects');
            setEditingProjectId(id);
            setCreatingProject(false);
          }}
        />
      )}

      {section === 'projects' && (
        <AdminProjectsView
          projects={projects}
          loading={loading}
          editingId={editingProjectId}
          creating={creatingProject}
          onStartCreate={() => {
            setCreatingProject(true);
            setEditingProjectId(null);
          }}
          onStartEdit={(id) => {
            setEditingProjectId(id);
            setCreatingProject(false);
          }}
          onCloseEditor={() => {
            setCreatingProject(false);
            setEditingProjectId(null);
          }}
          onReload={loadAll}
        />
      )}

      {section === 'services' && <AdminServicesView services={services} onReload={loadAll} />}
      {section === 'homepage' && <AdminHomepageView homepage={homepage} onReload={loadAll} />}
      {section === 'about' && <AdminAboutView about={about} onReload={loadAll} />}
      {section === 'process' && <AdminProcessView steps={processSteps} onReload={loadAll} />}
      {section === 'enquiries' && <AdminEnquiriesView enquiries={enquiries} onReload={loadAll} />}
      {section === 'media' && <AdminMediaView media={media} onReload={loadAll} />}
      {section === 'seo' && <AdminSeoView settings={settings} onReload={loadAll} />}
      {section === 'settings' && <AdminWebsiteSettingsView settings={settings} onReload={loadAll} />}
      {section === 'account' && <AdminAccountView />}
    </AdminLayout>
  );
}
