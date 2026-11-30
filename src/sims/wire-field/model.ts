// Magnetic fields of long straight wires and solenoids. No React here.
//
// Wires run perpendicular to the page. Axes: x right, y up, and a positive current comes out of
// the page, so its field circles counterclockwise.

import { MU0 } from '../constants';

export interface Wire {
  x: number;
  y: number;
  /** Current, A. Positive out of the page. */
  I: number;
}

/** B = mu0 I / 2 pi r around one long wire. */
export const wireField = (I: number, r: number): number => (MU0 * I) / (2 * Math.PI * r);

/** Vector field of several long parallel wires. */
export function fieldOfWires(wires: Wire[], x: number, y: number): { x: number; y: number } {
  let bx = 0;
  let by = 0;
  for (const w of wires) {
    const dx = x - w.x;
    const dy = y - w.y;
    const k = (MU0 * w.I) / (2 * Math.PI * (dx * dx + dy * dy));
    bx -= k * dy;
    by += k * dx;
  }
  return { x: bx, y: by };
}

/**
 * Force per length on wire 1 from wire 2, along the line joining them: mu0 I1 I2 / 2 pi d.
 * Positive means attraction (currents in the same direction).
 */
export const forcePerLength = (I1: number, I2: number, d: number): number => (MU0 * I1 * I2) / (2 * Math.PI * d);

/** Ideal long solenoid: mu0 n I inside, with n turns per metre. */
export const idealSolenoid = (turns: number, length: number, I: number): number => (MU0 * turns * I) / length;

/**
 * Field on the axis of a real solenoid, a distance x from its centre, adding up the fields of its
 * turns: B = (mu0 n I / 2)(cos a1 + cos a2), measured to the two ends.
 */
export function solenoidAxis(turns: number, length: number, radius: number, I: number, x: number): number {
  const toEnd = (d: number) => d / Math.hypot(d, radius);
  return (idealSolenoid(turns, length, I) / 2) * (toEnd(length / 2 - x) + toEnd(length / 2 + x));
}
