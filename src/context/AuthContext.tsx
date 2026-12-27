'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { adminApi } from '../lib/api';
import type { AdminUser } from '../types';

interface AuthContextValue {
  token: string | null;
  user: AdminUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  setup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateSession: (token: string, user: AdminUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Hold admin JWT strictly in JS memory rather than localStorage/sessionStorage
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await adminApi.login({ email, password });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const setup = useCallback(async (name: string, email: string, password: string) => {
    const res = await adminApi.setupAdmin({ name, email, password });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    const current = token;
    setToken(null);
    setUser(null);
    if (current) {
      await adminApi.logout(current).catch(() => {});
    }
  }, [token]);

  const updateSession = useCallback((nextToken: string, nextUser: AdminUser) => {
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        login,
        setup,
        logout,
        updateSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
