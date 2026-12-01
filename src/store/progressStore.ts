import { create } from 'zustand';
import { browserStorage, type StorageLike } from '../board/autosave';

/** Progress on one practice question. */
export interface QuestionProgress {
  attempts: number;
  /** Answered correctly at least once. */
  solved: boolean;
  /** Correct on the very first attempt (what accuracy stats will use). */
  firstTry: boolean;
}

/** Best self-scored result on one free response question. */
export interface FrqProgress {
  best: number;
  total: number;
}

export interface ProgressData {
  questions: Record<string, QuestionProgress>;
  /** Free response best scores, keyed "frq:unit:id". */
  frqs: Record<string, FrqProgress>;
  /** Unit numbers whose page has been opened. */
  visited: number[];
}

export const PROGRESS_KEY = 'physics-c-studio.progress.v1';

const empty = (): ProgressData => ({ questions: {}, frqs: {}, visited: [] });

/** Read saved progress, ignoring anything that does not check out. Never throws. */
export function loadProgress(storage: StorageLike | null): ProgressData {
  if (!storage) return empty();
  try {
    const raw = JSON.parse(storage.getItem(PROGRESS_KEY) ?? 'null') as unknown;
    if (typeof raw !== 'object' || raw === null) return empty();
    const r = raw as Record<string, unknown>;
    const out = empty();
    if (typeof r.questions === 'object' && r.questions !== null) {
      for (const [id, q] of Object.entries(r.questions as Record<string, unknown>)) {
        const p = q as Record<string, unknown>;
        if (
          typeof q === 'object' && q !== null && id.length <= 100 &&
          Number.isInteger(p.attempts) && (p.attempts as number) >= 0 &&
          typeof p.solved === 'boolean' && typeof p.firstTry === 'boolean'
        ) {
          // Object.create(null)-like safety: skip keys that would touch the prototype.
          if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
          out.questions[id] = { attempts: p.attempts as number, solved: p.solved, firstTry: p.firstTry };
        }
      }
    }
    if (typeof r.frqs === 'object' && r.frqs !== null) {
      for (const [id, f] of Object.entries(r.frqs as Record<string, unknown>)) {
        const p = f as Record<string, unknown>;
        if (id === '__proto__' || id === 'constructor' || id === 'prototype' || id.length > 120) continue;
        if (typeof f === 'object' && f !== null && Number.isInteger(p.best) && Number.isInteger(p.total) && (p.best as number) >= 0 && (p.best as number) <= (p.total as number)) {
          out.frqs[id] = { best: p.best as number, total: p.total as number };
        }
      }
    }
    if (Array.isArray(r.visited)) {
      out.visited = [...new Set(r.visited.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 13))];
    }
    return out;
  } catch {
    return empty();
  }
}

export function saveProgress(storage: StorageLike | null, data: ProgressData): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PROGRESS_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

interface ProgressState extends ProgressData {
  /** False when the last save could not be written (private window, storage full). */
  saveOk: boolean;
  /** Record one checked answer. */
  record: (id: string, correct: boolean) => void;
  visit: (unit: number) => void;
  /** Record a self-scored FRQ, keeping the best score. */
  saveFrq: (id: string, score: number, total: number) => void;
  reset: () => void;
}

const storage = browserStorage();

export const useProgressStore = create<ProgressState>()((set, get) => ({
  ...loadProgress(storage),
  saveOk: true,

  record: (id, correct) => {
    const prev = get().questions[id];
    const next: QuestionProgress = prev
      ? { attempts: prev.attempts + 1, solved: prev.solved || correct, firstTry: prev.firstTry }
      : { attempts: 1, solved: correct, firstTry: correct };
    set({ questions: { ...get().questions, [id]: next } });
  },

  visit: (unit) => {
    if (!get().visited.includes(unit)) set({ visited: [...get().visited, unit] });
  },

  saveFrq: (id, score, total) => {
    const prev = get().frqs[id];
    if (prev && prev.best >= score && prev.total === total) return;
    set({ frqs: { ...get().frqs, [id]: { best: score, total } } });
  },

  reset: () => set(empty()),
}));

// Save after every change. Progress changes only on a click, so no debounce is needed.
useProgressStore.subscribe((s, prev) => {
  if (s.questions === prev.questions && s.frqs === prev.frqs && s.visited === prev.visited) return;
  const saveOk = saveProgress(storage, { questions: s.questions, frqs: s.frqs, visited: s.visited });
  if (saveOk !== s.saveOk) useProgressStore.setState({ saveOk });
});

/** Solved and total counts for a unit's questions. */
export function unitScore(questions: Record<string, QuestionProgress>, ids: string[]) {
  const solved = ids.filter((id) => questions[id]?.solved).length;
  return { solved, total: ids.length };
}
