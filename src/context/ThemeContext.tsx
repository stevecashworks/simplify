'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { ThemeId } from '../types';

const PUBLIC_KEY = 'simplify_public_theme';
const ADMIN_KEY = 'simplify_admin_theme';

interface ThemeContextValue {
  publicTheme: ThemeId;
  adminTheme: ThemeId;
  activeTheme: ThemeId;
  availableThemes: ThemeId[];
  setPublicTheme: (theme: ThemeId) => void;
  setAdminTheme: (theme: ThemeId) => void;
  syncDefaults: (defaultTheme: ThemeId, available: ThemeId[]) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(key: string): ThemeId | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(key);
    if (val === 'dark' || val === 'light' || val === 'slate') return val;
    return null;
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const isAdminRoute = pathname.startsWith('/admin');

  const [availableThemes, setAvailableThemes] = useState<ThemeId[]>(['dark', 'light', 'slate']);
  const [publicTheme, setPublicThemeState] = useState<ThemeId>('dark');
  const [adminTheme, setAdminThemeState] = useState<ThemeId>('dark');

  useEffect(() => {
    const storedPublic = readStoredTheme(PUBLIC_KEY);
    if (storedPublic) setPublicThemeState(storedPublic);
    const storedAdmin = readStoredTheme(ADMIN_KEY);
    if (storedAdmin) setAdminThemeState(storedAdmin);
  }, []);

  const activeTheme = isAdminRoute ? adminTheme : publicTheme;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'slate');
    root.classList.add(activeTheme);
  }, [activeTheme]);

  const setPublicTheme = useCallback((theme: ThemeId) => {
    setPublicThemeState(theme);
    try {
      window.localStorage.setItem(PUBLIC_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const setAdminTheme = useCallback((theme: ThemeId) => {
    setAdminThemeState(theme);
    try {
      window.localStorage.setItem(ADMIN_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const syncDefaults = useCallback((defaultTheme: ThemeId, available: ThemeId[]) => {
    const validAvailable = available.length > 0 ? available : (['dark', 'light', 'slate'] as ThemeId[]);
    setAvailableThemes(validAvailable);
    const storedPublic = readStoredTheme(PUBLIC_KEY);
    if (!storedPublic && validAvailable.includes(defaultTheme)) {
      setPublicThemeState(defaultTheme);
    } else if (storedPublic && !validAvailable.includes(storedPublic)) {
      setPublicThemeState(validAvailable[0]);
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        publicTheme,
        adminTheme,
        activeTheme,
        availableThemes,
        setPublicTheme,
        setAdminTheme,
        syncDefaults,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
