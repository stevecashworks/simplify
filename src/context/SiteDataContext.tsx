'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { publicApi } from '../lib/api';
import type {
  AboutContent,
  HomepageContent,
  ProcessStep,
  Project,
  Service,
  WebsiteSettings,
} from '../types';
import { useTheme } from './ThemeContext';

interface SiteDataContextValue {
  settings: WebsiteSettings | null;
  homepage: HomepageContent | null;
  about: AboutContent | null;
  services: Service[];
  processSteps: ProcessStep[];
  projects: Project[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const { syncDefaults } = useTheme();
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [homepage, setHomepage] = useState<HomepageContent | null>(null);
  const [about, setAbout] = useState<AboutContent | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [processSteps, setProcessSteps] = useState<ProcessStep[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const [s, h, a, srv, proc, proj] = await Promise.all([
        publicApi.getSettings(),
        publicApi.getHomepage(),
        publicApi.getAbout(),
        publicApi.getServices(),
        publicApi.getProcess(),
        publicApi.getProjects(),
      ]);
      setSettings(s);
      setHomepage(h);
      setAbout(a);
      setServices(srv);
      setProcessSteps(proc);
      setProjects(proj);
      syncDefaults(s.defaultTheme, s.availableThemes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load website content.');
    } finally {
      setLoading(false);
    }
  }, [syncDefaults]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <SiteDataContext.Provider
      value={{
        settings,
        homepage,
        about,
        services,
        processSteps,
        projects,
        loading,
        error,
        refresh,
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider');
  return ctx;
}
