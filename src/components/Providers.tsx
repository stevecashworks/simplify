'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '../context/AuthContext';
import { SiteDataProvider } from '../context/SiteDataContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <SiteDataProvider>{children}</SiteDataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
