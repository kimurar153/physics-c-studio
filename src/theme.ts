// Light, dark, or follow the system. No React here.
//
// The choice is saved in localStorage and applied as a class on <html> (see the dark theme in
// src/index.css). index.html runs the same logic inline before the page paints, so a dark page
// does not flash white on load.

import { browserStorage, type StorageLike } from './board/autosave';

export type Theme = 'system' | 'light' | 'dark';
export const THEME_KEY = 'physics-c-studio.theme';
export const THEMES: Theme[] = ['system', 'light', 'dark'];

export function loadTheme(storage: StorageLike | null): Theme {
  try {
    const t = storage?.getItem(THEME_KEY);
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

export function saveTheme(storage: StorageLike | null, theme: Theme): void {
  try {
    storage?.setItem(THEME_KEY, theme);
  } catch {
    // A blocked storage only means the choice is not remembered.
  }
}

/** The class for <html>: none for system, so the media query decides. */
export const themeClass = (t: Theme): string => (t === 'system' ? '' : t);

export const nextTheme = (t: Theme): Theme => THEMES[(THEMES.indexOf(t) + 1) % THEMES.length];

export function applyTheme(t: Theme, root: { className: string } = document.documentElement): void {
  root.className = themeClass(t);
}

export const themeStorage = (): StorageLike | null => browserStorage();
