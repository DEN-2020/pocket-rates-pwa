import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export type ThemePreference = 'system' | 'light' | 'dark';

const storageKey = 'pocket-rates-theme';

export function readThemePreference(): ThemePreference {
  try {
    const value = localStorage.getItem(storageKey);
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system';
  } catch {
    return 'system';
  }
}

export function resolveEffectiveTheme(theme: ThemePreference): 'light' | 'dark' {
  if (theme === 'light' || theme === 'dark') return theme;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

async function syncNativeStatusBar(effective: 'light' | 'dark'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: effective === 'light' ? Style.Light : Style.Dark });
    await StatusBar.setBackgroundColor({ color: effective === 'light' ? '#eef2f8' : '#080b10' });
  } catch {
    // Ignore status bar errors on unsupported platforms
  }
}

export function applyTheme(theme: ThemePreference): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (theme === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }

  root.style.colorScheme = theme === 'system' ? 'light dark' : theme;

  const effective = resolveEffectiveTheme(theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', effective === 'light' ? '#eef2f8' : '#080b10');
  }

  void syncNativeStatusBar(effective);
}

export function saveThemePreference(theme: ThemePreference): void {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Ignore storage access errors
  }
  applyTheme(theme);
}
