// Physical limits on DC steady-state readings. No React here.
//
// In DC steady state capacitors are open and inductors are wires, so the circuit is resistors,
// bulbs, and sources. By superposition, and because resistive networks have no gain:
//
//   any resistor or bulb       |v| <= sum|V| + sum|I| * R_k     |i| <= sum|V| / R_k + sum|I|
//   any source, wire, meter    |i| <= sum|I| + sum|V| * sum(1/R)
//
// so every real reading is within
//
//   current limit  I_max = sum|I| + sum|V| * sum(1 / R)
//   voltage limit  V_max = sum|V| + sum|I| * sum(R)
//
// A node held up only by the solver's leakage conductance (a current source with no path) sits
// near I / GMIN, far past these limits, which gives it away.
//
// These limits are for DC only. In Time mode, energy stored earlier (a capacitor charged before
// the battery was turned down), ramps (a battery straight across an inductor), and pumping by
// toggling switches all legitimately exceed any limit built from part values. Time mode finds
// its artifacts by the step-size test in artifacts.ts instead.

import type { CircuitElement } from './types';

export interface Bounds {
  v: number;
  i: number;
}

/** How far past the limit a DC reading must be before it is treated as an artifact. */
export const MARGIN = 10;

export function dcBounds(elements: CircuitElement[]): Bounds {
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const vals = (t: CircuitElement['type']) => elements.filter((e) => e.type === t).map((e) => Math.abs(e.value));
  const sumV = sum(vals('V'));
  const sumI = sum(vals('I'));
  const rs = [...vals('R'), ...vals('B')].filter((r) => r > 0);
  const i = sumI + sumV * sum(rs.map((r) => 1 / r));
  const v = sumV + sumI * sum(rs);
  // Floors keep an all-zero circuit from making every tiny value look huge.
  return { v: Math.max(v, 1e-9), i: Math.max(i, 1e-12) };
}

/** True if a reading is far beyond anything the circuit's sources could produce in DC. */
export const beyond = (x: number | null | undefined, limit: number): boolean =>
  x !== null && x !== undefined && Number.isFinite(x) && Math.abs(x) > MARGIN * limit;
