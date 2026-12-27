'use client';

import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import type { ThemeId } from '../types';

const THEME_META: Record<ThemeId, { label: string; icon: typeof Moon }> = {
  dark: { label: 'Dark', icon: Moon },
  light: { label: 'Light', icon: Sun },
  slate: { label: 'Slate', icon: Monitor },
};

export function ThemeSelector({
  scope = 'public',
  compact = false,
}: {
  scope?: 'public' | 'admin';
  compact?: boolean;
}) {
  const { publicTheme, adminTheme, availableThemes, setPublicTheme, setAdminTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = scope === 'admin' ? adminTheme : publicTheme;
  const setTheme = scope === 'admin' ? setAdminTheme : setPublicTheme;
  const themes = scope === 'admin' ? (['dark', 'light', 'slate'] as ThemeId[]) : availableThemes;
  const CurrentIcon = THEME_META[current]?.icon || Moon;

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (themes.length <= 1) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${THEME_META[current].label}. Click to change theme.`}
        className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md border text-xs font-medium transition-colors ${
          compact ? 'h-9 px-2.5' : 'h-9 px-3'
        }`}
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-secondary)',
        }}
      >
        <CurrentIcon className="h-3.5 w-3.5" aria-hidden="true" />
        {!compact && <span>{THEME_META[current].label}</span>}
        <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-36 overflow-hidden rounded-lg border py-1 shadow-lg"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {themes.map((t) => {
            const meta = THEME_META[t];
            const Icon = meta.icon;
            const active = t === current;
            return (
              <button
                key={t}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(t);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {meta.label}
                </span>
                {active && <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
