import { useSyncExternalStore } from 'react';
import type { AccountType } from '../../utils/auth';

const event = 'careerconnect-theme-change';
const key = (portal: AccountType) => `careerconnect.theme.${portal}`;
export type ThemeMode = 'light' | 'dark' | 'system';
const temporaryTheme: Partial<Record<AccountType, ThemeMode>> = {};
const systemQuery = '(prefers-color-scheme: dark)';

function readTheme(portal: AccountType): ThemeMode {
  const temporary = temporaryTheme[portal];
  if (temporary) return temporary;
  try {
    const value = localStorage.getItem(key(portal)) ?? (portal === 'Admin' ? localStorage.getItem('adminTheme') : null);
    return value === 'dark' || value === 'system' ? value : 'light';
  } catch { return 'light'; }
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(systemQuery);
  media?.addEventListener('change', onChange);
  window.addEventListener(event, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    media?.removeEventListener('change', onChange);
    window.removeEventListener(event, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readDark(portal: AccountType) {
  const mode = readTheme(portal);
  return mode === 'dark' || (mode === 'system' && Boolean(window.matchMedia?.(systemQuery).matches));
}

export function setPortalTheme(portal: AccountType, mode: ThemeMode) {
  try { localStorage.setItem(key(portal), mode); delete temporaryTheme[portal]; }
  catch { temporaryTheme[portal] = mode; }
  window.dispatchEvent(new Event(event));
}

export function usePortalTheme(portal: AccountType) {
  return useSyncExternalStore(subscribe, () => readTheme(portal));
}

export function usePortalDarkMode(portal: AccountType) {
  return useSyncExternalStore(subscribe, () => readDark(portal));
}
