// Automatic time step for transient runs. No React here.
//
// Backward Euler is only accurate when the step is small compared with the circuit's fastest time
// scale. Presets ship a hand picked dt; an edited or hand built circuit gets one from here:
//
//   each capacitor:     tau = C * R_th   (R_th = resistance the capacitor sees)
//   each inductor:      tau = L / R_th
//   each L and C pair:  sqrt(L C)        (1/omega0 for an LC loop)
//
// R_th is found with the solver itself: sources are zeroed, the part is replaced by a 1 A test
// current source, and R_th = |V| across it. Parts of the other type are always set the way they
// look at high frequency: testing a capacitor, inductors are open; testing an inductor, capacitors
// are shorted. Parts of the same type are tried both ways, and the smaller time scale wins:
//   'fast': other capacitors shorted / other inductors open (high frequency)
//   'slow': other capacitors open / other inductors shorted
// 'fast' alone misses capacitors in parallel (the other capacitor shorts the one being tested) and
// inductors in series (the other inductor opens the loop). For those, 'slow' gives R*C1 or L1/R,
// which is shorter than the true R*(C1+C2) or (L1+L2)/R, so the step errs on the fine side.
// Only the same type is flipped, so a series RLC or a parallel LC tank does not pick up a fake
// R*C or L/R scale: there the capacitor sees an open (or the inductor a short) and sqrt(LC) rules.
//
// The step is the smallest time scale divided by STEPS_PER_TAU, rounded down to 1, 2, or 5 times a
// power of ten so the clock reads cleanly.
//
// Substeps: backward Euler damps an LC oscillation by about pi * w * h of its amplitude per period
// (w = 1/sqrt(LC), h = solver step). Circuits with an inductor and a capacitor get enough substeps
// to keep that under 0.5% over the first LC_PERIODS periods, up to MAX_SUBSTEPS.

import { solveCircuit } from './solver';
import type { CircuitElement } from './types';

export const STEPS_PER_TAU = 100;
/** Step used when the circuit has no capacitors or inductors (nothing changes with time). */
export const DEFAULT_DT = 1e-3;
const MIN_DT = 1e-9;
const MAX_DT = 1;
/** Test results above this are treated as an open circuit (only GMIN holds the node). */
const R_OPEN = 1e9;
/** Below this the part is shorted out and has no dynamics of its own. */
const R_SHORT = 1e-9;

export const BASE_SUBSTEPS = 4;
export const MAX_SUBSTEPS = 64;
/** Number of LC periods over which numerical damping must stay under 0.5% of the swing. */
export const LC_PERIODS = 10;

export type OtherParts = 'fast' | 'slow';

/** Resistance seen by one capacitor or inductor, or null if it sees an open or a short. */
export function theveninResistance(
  elements: CircuitElement[],
  partId: string,
  others: OtherParts = 'fast',
): number | null {
  const part = elements.find((e) => e.id === partId);
  if (!part) return null;
  // How the other capacitors and inductors are treated while this part is tested.
  const shortOtherCaps = part.type === 'L' || others === 'fast';
  const shortOtherInds = part.type === 'L' && others === 'slow';
  const test: CircuitElement[] = [];
  for (const e of elements) {
    if (e.id === partId) continue;
    switch (e.type) {
      case 'V':
        test.push({ ...e, value: 0 }); // zeroed voltage source is a short
        break;
      case 'I':
        break; // zeroed current source is an open
      case 'C':
        if (shortOtherCaps) test.push({ ...e, type: 'W', value: 0 }); // otherwise left open
        break;
      case 'L':
        if (shortOtherInds) test.push({ ...e, type: 'W', value: 0 }); // otherwise left open
        break;
      default:
        test.push(e);
    }
  }
  // 1 A from b to a through the test source, so V(a) - V(b) = +R_th.
  test.push({ id: '__test__', type: 'I', a: part.b, b: part.a, value: 1 });
  if (!test.some((e) => e.type === 'GND')) test.push({ id: '__gnd__', type: 'GND', a: part.b, b: part.b, value: 0 });
  const r = solveCircuit(test, { mode: 'dc' });
  if (!r.ok) return null;
  const R = Math.abs(r.elV.__test__);
  if (!Number.isFinite(R) || R > R_OPEN || R < R_SHORT) return null;
  return R;
}

/** Smallest characteristic time of the circuit, or null if nothing changes with time. */
export function fastestTimeScale(elements: CircuitElement[]): number | null {
  const caps = elements.filter((e) => e.type === 'C' && e.value > 0);
  const inds = elements.filter((e) => e.type === 'L' && e.value > 0);
  const scales: number[] = [];
  for (const others of ['fast', 'slow'] as const) {
    for (const c of caps) {
      const R = theveninResistance(elements, c.id, others);
      if (R !== null) scales.push(c.value * R);
    }
    for (const l of inds) {
      const R = theveninResistance(elements, l.id, others);
      if (R !== null) scales.push(l.value / R);
    }
  }
  for (const l of inds) for (const c of caps) scales.push(Math.sqrt(l.value * c.value));
  const valid = scales.filter((s) => Number.isFinite(s) && s > 0);
  return valid.length ? Math.min(...valid) : null;
}

/** Largest 1, 2, or 5 times a power of ten that is <= x. */
export function niceFloor(x: number): number {
  // Nudge up by a part per billion so round off (1000 * 1e-4 = 0.09999...) does not drop a step.
  const y = x * (1 + 1e-9);
  const p = 10 ** Math.floor(Math.log10(y));
  const m = y / p;
  const nice = m >= 5 ? 5 : m >= 2 ? 2 : 1;
  return nice * p;
}

/** Time step for a transient run of this circuit. */
export function autoDt(elements: CircuitElement[]): number {
  const tau = fastestTimeScale(elements);
  if (tau === null) return DEFAULT_DT;
  return Math.min(Math.max(niceFloor(tau / STEPS_PER_TAU), MIN_DT), MAX_DT);
}

/** Solver substeps per displayed step of length dt (see the note at the top). */
export function autoSubsteps(elements: CircuitElement[], dt: number): number {
  const caps = elements.filter((e) => e.type === 'C' && e.value > 0);
  const inds = elements.filter((e) => e.type === 'L' && e.value > 0);
  if (!caps.length || !inds.length) return BASE_SUBSTEPS;
  let fastest = Infinity;
  for (const l of inds) for (const c of caps) fastest = Math.min(fastest, Math.sqrt(l.value * c.value));
  // Loss per period ~ pi * h / sqrt(LC). Keep LC_PERIODS * that <= 0.005.
  const hMax = (0.005 / (Math.PI * LC_PERIODS)) * fastest;
  return Math.min(Math.max(BASE_SUBSTEPS, Math.ceil(dt / hMax)), MAX_SUBSTEPS);
}
