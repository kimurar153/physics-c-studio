// Autosave the board to browser storage. No React here.
//
// Storage can be missing or throw (private windows, blocked site data, tests in Node), so every
// access is guarded and the app falls back to the default preset.

import { parseFile, toJSON, type BoardSnapshot, type CircuitFile } from './circuitFile';

export const AUTOSAVE_KEY = 'physics-c-studio.board.v1';
export const AUTOSAVE_DELAY_MS = 500;

/** The part of the Storage API we use, so tests can pass a fake. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Save the board. Returns false if storage is unavailable or full. */
export function saveBoard(storage: StorageLike | null, s: BoardSnapshot): boolean {
  if (!storage) return false;
  try {
    storage.setItem(AUTOSAVE_KEY, toJSON(s));
    return true;
  } catch {
    return false;
  }
}

/** The last saved board, or null if there is none or it does not check out. */
export function loadBoard(storage: StorageLike | null): CircuitFile | null {
  if (!storage) return null;
  try {
    const text = storage.getItem(AUTOSAVE_KEY);
    if (!text) return null;
    const parsed = parseFile(text);
    return parsed.ok ? parsed.file : null;
  } catch {
    return null;
  }
}
