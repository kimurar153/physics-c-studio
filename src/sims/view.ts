// Mapping a world rectangle (metres, y up) onto an SVG drawing. No React here.

import { fmtSI } from '../sim/units';

export interface Vec {
  x: number;
  y: number;
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** fmtSI, but in scientific notation below 1 pico, where fmtSI would end up at 0. */
export const fmtSmall = (v: number, unit: string): string =>
  v !== 0 && Math.abs(v) < 1e-12 ? `${v.toExponential(2)} ${unit}` : fmtSI(v, unit);

/** Width of every sim drawing, in SVG units. Height follows the world's shape. */
export const W = 640;

export interface View {
  b: Bounds;
  /** SVG units per metre. */
  s: number;
  h: number;
  px: (p: Vec) => Vec;
}

export function makeView(b: Bounds): View {
  const s = W / (b.x1 - b.x0);
  return { b, s, h: (b.y1 - b.y0) * s, px: (p) => ({ x: (p.x - b.x0) * s, y: (b.y1 - p.y) * s }) };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
export const clampTo = (p: Vec, b: Bounds): Vec => ({ x: clamp(p.x, b.x0, b.x1), y: clamp(p.y, b.y0, b.y1) });

/** A mass in kilograms, without SI prefixes (fmtSI would write 500 g as "500 mkg"). */
export const kg = (m: number): string => `${Number(m.toFixed(3))} kg`;

/** A round upper limit for a graph: 1, 2, or 5 times a power of 10, at least x. */
export function niceCeil(x: number): number {
  if (!(x > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  const m = x / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}
