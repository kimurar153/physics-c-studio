// The practice engine: mixed quizzes, the missed question list, and accuracy by unit.
// No React here, so it can be tested in Node.
//
// Stats count only questions that belong to a real unit (the template's answers are saved under
// "template:..." ids and are left out because they are never in the pool).

import type { Question } from '../content/parse';
import type { QuestionProgress } from '../store/progressStore';

export interface PoolItem {
  unit: number;
  /** Progress id, "unit:questionId". */
  pid: string;
  /** 1-based number of the question on its unit page. */
  number: number;
  question: Question;
}

type Progress = Record<string, QuestionProgress>;

/** Every question of every unit, in unit order. */
export function questionPool(byUnit: Map<number, Question[]>): PoolItem[] {
  return [...byUnit.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([unit, qs]) => qs.map((question, k) => ({ unit, pid: `${unit}:${question.id}`, number: k + 1, question })));
}

/** A small seeded random number generator (mulberry32), so a quiz can be rebuilt and tested. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A mixed quiz: up to `count` different questions from the chosen units, in random order. With
 * several units, questions are dealt in turn from each unit's shuffled list, so no unit crowds
 * out the others. Within a unit, questions not solved yet come before solved ones.
 */
export function buildQuiz(pool: PoolItem[], units: number[], count: number, seed: number, solved: ReadonlySet<string> = new Set()): PoolItem[] {
  const rand = seededRandom(seed);
  const shuffle = <T,>(xs: T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const decks = shuffle([...new Set(units)]).map((u) =>
    shuffle(pool.filter((p) => p.unit === u)).sort((a, b) => Number(solved.has(a.pid)) - Number(solved.has(b.pid))),
  );
  const dealt: PoolItem[] = [];
  for (let round = 0; dealt.length < count && decks.some((d) => d.length > round); round++) {
    for (const d of decks) if (round < d.length && dealt.length < count) dealt.push(d[round]);
  }
  return shuffle(dealt);
}

/** A quiz keeps the first checked answer to each question; later tries do not change its score. */
export const recordFirst = (first: Readonly<Record<string, boolean>>, pid: string, correct: boolean): Record<string, boolean> =>
  pid in first ? first : { ...first, [pid]: correct };

/** How a quiz went: right on the first answer, answered at all, and the ones missed. */
export function quizScore(items: PoolItem[], first: Readonly<Record<string, boolean>>) {
  return {
    right: items.filter((p) => first[p.pid] === true).length,
    answered: items.filter((p) => p.pid in first).length,
    missed: items.filter((p) => first[p.pid] === false),
  };
}

export interface Missed extends PoolItem {
  attempts: number;
  /** Solved on a later try. Still listed, since it was missed once. */
  solved: boolean;
}

/** Every question answered wrong at least once: the ones still unsolved first, then by unit. */
export function missedQuestions(pool: PoolItem[], progress: Progress): Missed[] {
  return pool
    .flatMap((p) => {
      const q = progress[p.pid];
      return q && q.attempts > 0 && !q.firstTry ? [{ ...p, attempts: q.attempts, solved: q.solved }] : [];
    })
    .sort((a, b) => Number(a.solved) - Number(b.solved) || a.unit - b.unit || a.number - b.number);
}

export interface Accuracy {
  /** Questions with at least one checked answer. */
  attempted: number;
  /** Of those, right on the first try. */
  firstTry: number;
  solved: number;
  total: number;
  /** firstTry / attempted, or null before any attempt. */
  rate: number | null;
}

export function accuracyOf(items: PoolItem[], progress: Progress): Accuracy {
  let attempted = 0;
  let firstTry = 0;
  let solved = 0;
  for (const p of items) {
    const q = progress[p.pid];
    if (!q || q.attempts === 0) continue;
    attempted++;
    if (q.firstTry) firstTry++;
    if (q.solved) solved++;
  }
  return { attempted, firstTry, solved, total: items.length, rate: attempted ? firstTry / attempted : null };
}

/** Accuracy for each unit, and for everything together. */
export function accuracyByUnit(pool: PoolItem[], progress: Progress): { units: Map<number, Accuracy>; overall: Accuracy } {
  const units = new Map<number, Accuracy>();
  for (const u of new Set(pool.map((p) => p.unit))) units.set(u, accuracyOf(pool.filter((p) => p.unit === u), progress));
  return { units, overall: accuracyOf(pool, progress) };
}

/** "60%" or "—". */
export const fmtRate = (rate: number | null): string => (rate === null ? '—' : `${Math.round(rate * 100)}%`);
