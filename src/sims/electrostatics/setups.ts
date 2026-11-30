// Starting charges, and the rules for editing them. No React here.

import { makeView, type Vec } from '../view';
import type { Charge } from './model';

export const NC = 1e-9;
export const MAX_CHARGES = 6;

/** The visible plane, meters. */
export const VIEW = makeView({ x0: -0.8, y0: -0.5, x1: 0.8, y1: 0.5 });

export type SetupName = 'single' | 'dipole' | 'like' | 'line';

export const SETUPS: Record<SetupName, Charge[]> = {
  single: [{ x: 0, y: 0, q: 2 * NC }],
  dipole: [
    { x: -0.2, y: 0, q: 2 * NC },
    { x: 0.2, y: 0, q: -2 * NC },
  ],
  like: [
    { x: -0.2, y: 0, q: 2 * NC },
    { x: 0.2, y: 0, q: 2 * NC },
  ],
  line: [-0.4, -0.2, 0, 0.2, 0.4].map((x) => ({ x, y: 0, q: NC })),
};

/** Two charges on one spot would make every field infinite there, so they stay this far apart. */
export const MIN_SPACING = 0.04;

/** Move charge k, or return the same list if that would put it on top of another. */
export function moveCharge(charges: Charge[], k: number, p: Vec): Charge[] {
  if (charges.some((c, j) => j !== k && Math.hypot(c.x - p.x, c.y - p.y) < MIN_SPACING)) return charges;
  return charges.map((c, j) => (j === k ? { ...c, x: p.x, y: p.y } : c));
}

/** Add +1 nC at a free spot, or return the same list if there are enough already. */
export function addCharge(charges: Charge[]): Charge[] {
  const spots: Vec[] = [0, 0.15, -0.15, 0.3, -0.3].flatMap((y) => [0, 0.2, -0.2, 0.4, -0.4].map((x) => ({ x, y })));
  const spot = spots.find((s) => charges.every((c) => Math.hypot(c.x - s.x, c.y - s.y) >= 2 * MIN_SPACING));
  return !spot || charges.length >= MAX_CHARGES ? charges : [...charges, { ...spot, q: NC }];
}

/** Remove charge k, keeping at least one. */
export const removeCharge = (charges: Charge[], k: number): Charge[] =>
  charges.length <= 1 ? charges : charges.filter((_, j) => j !== k);
