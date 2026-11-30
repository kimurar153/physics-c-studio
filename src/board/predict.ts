// Predict mode grading. No React here, so it can be unit tested.

import type { CircuitElement, SolveResult } from '../sim/types';

export type Verdict = 'correct' | 'close' | 'off';

/** Within this fraction of the actual magnitude counts as correct. */
export const CORRECT_WITHIN = 0.05;
/** Within this fraction counts as close. */
export const CLOSE_WITHIN = 0.2;
/** Readings smaller than this are treated as zero. */
const ZERO = 1e-9;

export interface Grade {
  verdict: Verdict;
  /** |(|predicted| - |actual|)| / |actual| as a percent, or null when the actual value is zero. */
  errorPct: number | null;
  /** True when both are nonzero and point opposite ways (sign of V or direction of I). */
  wrongSign: boolean;
}

/**
 * Compare a prediction with the solver's value. Magnitudes are graded; a wrong sign is reported
 * separately so a student who got the size right still sees that part of their answer worked.
 */
export function gradePrediction(predicted: number, actual: number): Grade {
  const p = Math.abs(predicted);
  const a = Math.abs(actual);
  const wrongSign = p > ZERO && a > ZERO && Math.sign(predicted) !== Math.sign(actual);
  if (a <= ZERO) {
    return { verdict: p <= ZERO ? 'correct' : 'off', errorPct: null, wrongSign: false };
  }
  const err = Math.abs(p - a) / a;
  const verdict: Verdict = err <= CORRECT_WITHIN ? 'correct' : err <= CLOSE_WITHIN ? 'close' : 'off';
  return { verdict, errorPct: err * 100, wrongSign };
}

/**
 * The value to grade a Time mode prediction against. "Right now" is solved with a tiny step h, so a
 * quantity that is really 0 (the voltage on an uncharged capacitor, the current in a fresh inductor)
 * reads something proportional to h, such as 50 nV. Given the same reading on a 10 times finer step,
 * the limit as h goes to 0 is (10 finer - now) / 9. If that is nothing next to the reading, it is 0.
 */
export function gradedReading(now: number, finer: number): number {
  return Math.abs((10 * finer - now) / 9) < 0.01 * Math.abs(now) ? 0 : now;
}

/** The solver's leakage conductance from every node (GMIN in solver.ts). */
const LEAK_G = 1e-12;
/** Double precision round-off, with room for a few operations. */
const ROUND = 8 * Number.EPSILON;

/**
 * The largest reading a part can show when its true value is 0: what the solver's own limits leave
 * behind. Leakage: each node leaks up to LEAK_G times the board's largest voltage, which can show
 * as current anywhere and as up to 1e-5 of that voltage across 10 MOhm. Round-off: in Time mode a
 * capacitor's current is C dV / h, so one unit of round-off in V is multiplied by C / h. `h` is the step "right now" is solved with, or null in DC.
 */
export function zeroFloor(
  el: CircuitElement,
  q: 'V' | 'I',
  elements: CircuitElement[],
  r: SolveResult,
  flagged: (id: string) => { v: boolean; i: boolean },
  h: number | null,
): number {
  if (!r.ok) return 0;
  let V = 0;
  for (const e of elements) {
    const f = flagged(e.id);
    if (!f.v) V = Math.max(V, Math.abs(r.elV[e.id] ?? 0));
  }
  const nodes = Object.keys(r.nodeV).length;
  // An inductor's voltage is not given an L / h term: a slow inductor next to a fast part reads its
  // real voltage exactly, and such a term graded a real 0.5 V as 0.
  if (q === 'V') return 1e-5 * V;
  const roundC = h && el.type === 'C' ? (ROUND * el.value * V) / h : 0;
  return 10 * nodes * LEAK_G * V + roundC;
}

/** A prediction of exactly 0 for a reading that is 0 as far as this solver can tell. */
export const isZeroEnough = (predicted: number, actual: number, floor: number): boolean =>
  predicted === 0 && Math.abs(actual) <= floor;

/** Error percent for display: two significant figures below 10%, whole numbers above. */
export const fmtPct = (pct: number): string =>
  pct < 0.05 ? '0' : pct < 10 ? pct.toPrecision(2) : String(Math.round(pct));

/** A prediction counts toward the score only if its size is correct and its sign is right. */
export const countsAsCorrect = (g: Grade): boolean => g.verdict === 'correct' && !g.wrongSign;

export const predictionKey = (id: string, q: 'V' | 'I') => `${id}:${q}`;
