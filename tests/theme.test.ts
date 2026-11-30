/// <reference types="node" />
// Vitest blanks CSS imports, so the stylesheet is read from disk.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHORTCUTS } from '../src/board/shortcuts';
import { applyTheme, loadTheme, nextTheme, saveTheme, themeClass, THEME_KEY } from '../src/theme';
import indexHtml from '../index.html?raw';

/** Every component's source, read by Vite. */
const components = import.meta.glob('../src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe('theme', () => {
  it('cycles Auto, Light, Dark and remembers the choice', () => {
    const s = memory();
    expect(loadTheme(s)).toBe('system');
    expect([nextTheme('system'), nextTheme('light'), nextTheme('dark')]).toEqual(['light', 'dark', 'system']);
    saveTheme(s, 'dark');
    expect(s.m.get(THEME_KEY)).toBe('dark');
    expect(loadTheme(s)).toBe('dark');
    saveTheme(s, 'system');
    expect(loadTheme(s)).toBe('system');
  });

  it('ignores junk and blocked storage', () => {
    const s = memory();
    s.setItem(THEME_KEY, 'neon');
    expect(loadTheme(s)).toBe('system');
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadTheme(blocked)).toBe('system');
    expect(() => saveTheme(blocked, 'dark')).not.toThrow();
    expect(loadTheme(null)).toBe('system');
  });

  it('sets the class on <html>: none for Auto, so the system setting decides', () => {
    const root = { className: 'x' };
    applyTheme('dark', root);
    expect(root.className).toBe('dark');
    applyTheme('system', root);
    expect(root.className).toBe('');
    expect(themeClass('light')).toBe('light');
  });

  it('index.html applies the theme with the same storage key', () => {
    expect(indexHtml).toContain(`'${THEME_KEY}'`);
  });

  it('components use only the palettes the dark theme remaps, and both dark blocks match', () => {
    const used = new Set<string>();
    expect(Object.keys(components).length).toBeGreaterThan(20);
    for (const source of Object.values(components)) {
      for (const m of source.matchAll(/\b(?:bg|text|border|accent|ring|outline|fill|stroke|from|to|via|divide|decoration)-([a-z]+)-\d{2,3}\b/g)) used.add(m[1]);
    }
    expect([...used].filter((p) => !['slate', 'blue', 'emerald', 'amber', 'red', 'violet'].includes(p))).toEqual([]);
    const css = readFileSync('src/index.css', 'utf-8');
    const root = css.match(/:root\.dark \{([^}]*)\}/)![1];
    const media = css.match(/:root:not\(\.light\) \{([^}]*)\}/)![1];
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
    expect(norm(media)).toBe(norm(root));
  });

  it('the shortcut list names each key once', () => {
    const keys = SHORTCUTS.map(([k]) => k);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['Space', '?', 'Esc']));
  });
});
