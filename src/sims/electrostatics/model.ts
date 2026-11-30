// Point charges in a plane: field, potential, field lines, equipotentials, and flux.
// No React here. SI units throughout: metres, coulombs, N/C, volts.
//
// The charges are real 3D point charges that happen to lie in the plane of the screen, so every
// field and potential uses the 1/r^2 and 1/r laws. Pictures show a slice through that plane, so
// the spacing of drawn lines is only a rough guide to field strength.

import { EPS0, K } from '../constants';
import type { Bounds, Vec } from '../view';

export interface Charge {
  x: number;
  y: number;
  q: number;
}

/** E = sum of k q r / r^3. Infinite on top of a charge. */
export function fieldAt(charges: Charge[], p: Vec): Vec {
  let x = 0;
  let y = 0;
  for (const c of charges) {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const r = Math.hypot(dx, dy);
    const k = (K * c.q) / (r * r * r);
    x += k * dx;
    y += k * dy;
  }
  return { x, y };
}

/** V = sum of k q / r, zero at infinity. */
export function potentialAt(charges: Charge[], p: Vec): number {
  return charges.reduce((v, c) => v + (K * c.q) / Math.hypot(p.x - c.x, p.y - c.y), 0);
}

/** Work you do to move a charge slowly from a to b: q (Vb - Va). */
export const moveWork = (charges: Charge[], q: number, a: Vec, b: Vec): number =>
  q * (potentialAt(charges, b) - potentialAt(charges, a));

// ---------------------------------------------------------------- field lines

const inside = (p: Vec, b: Bounds) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;

/**
 * Follow the field from a point (dir 1 along E, -1 against it) in steps of length h with RK4,
 * until the line reaches a charge, leaves the bounds, or meets a point of zero field.
 */
export function traceLine(charges: Charge[], start: Vec, dir: 1 | -1, b: Bounds, h: number, maxSteps = 4000): Vec[] {
  const unit = (p: Vec): Vec | null => {
    const e = fieldAt(charges, p);
    const m = Math.hypot(e.x, e.y);
    return Number.isFinite(m) && m > 0 ? { x: (dir * e.x) / m, y: (dir * e.y) / m } : null;
  };
  const at = (p: Vec, d: Vec, s: number): Vec => ({ x: p.x + d.x * s, y: p.y + d.y * s });
  const line = [start];
  let p = start;
  for (let n = 0; n < maxSteps; n++) {
    const k1 = unit(p);
    const k2 = k1 && unit(at(p, k1, h / 2));
    const k3 = k2 && unit(at(p, k2, h / 2));
    const k4 = k3 && unit(at(p, k3, h));
    if (!k1 || !k2 || !k3 || !k4) break;
    const d = { x: (k1.x + 2 * k2.x + 2 * k3.x + k4.x) / 6, y: (k1.y + 2 * k2.y + 2 * k3.y + k4.y) / 6 };
    // Opposing directions inside one step mean it straddles a charge or a null point.
    if (Math.hypot(d.x, d.y) < 0.5) break;
    p = at(p, d, h);
    line.push(p);
    const end = charges.find((c) => c.q * dir < 0 && Math.hypot(p.x - c.x, p.y - c.y) < 1.5 * h);
    if (end) {
      line.push({ x: end.x, y: end.y });
      break;
    }
    if (!inside(p, b)) break;
  }
  return line;
}

/**
 * Field lines for a set of charges. Charges of the sign with the larger total get lines evenly
 * spaced around them, in proportion to |q|. The other charges receive whatever lines reach them,
 * plus lines that come in from outside the bounds (a dipole's line can loop far away before it
 * returns). In a flat slice the number that arrive is not exactly proportional to |q|, because
 * lines also arrive from out of the plane. Every line is returned in the direction of E.
 */
export function fieldLines(charges: Charge[], b: Bounds, h: number, linesPerUnit: number, unitCharge: number): Vec[][] {
  const net = charges.reduce((s, c) => s + c.q, 0);
  const dir: 1 | -1 = net >= 0 ? 1 : -1;
  const lines: Vec[][] = [];
  for (const c of charges) {
    if (c.q === 0) continue;
    const main = c.q * dir > 0;
    const way: 1 | -1 = c.q > 0 ? 1 : -1;
    const n = Math.round((linesPerUnit * Math.abs(c.q)) / unitCharge);
    for (let k = 0; k < n; k++) {
      // Keep lines off the symmetry axes, where many would run into a point of zero field. Half a
      // step does that and stays symmetric for an even count, but would put an odd one on an axis.
      const a = (2 * Math.PI * (k + (n % 2 ? 0.3 : 0.5))) / n;
      const start = { x: c.x + 2 * h * Math.cos(a), y: c.y + 2 * h * Math.sin(a) };
      const line = [{ x: c.x, y: c.y }, ...traceLine(charges, start, way, b, h)];
      const end = line[line.length - 1];
      if (!main && inside(end, b)) continue;
      lines.push(way === 1 ? line : line.reverse());
    }
  }
  return lines;
}

// ---------------------------------------------------------------- equipotentials

/** Segments of the curve V = level inside the bounds, by marching squares on an n x n grid. */
export function contour(f: (p: Vec) => number, level: number, b: Bounds, n: number): [Vec, Vec][] {
  const dx = (b.x1 - b.x0) / n;
  const dy = (b.y1 - b.y0) / n;
  const val: number[][] = [];
  for (let j = 0; j <= n; j++) {
    val.push([]);
    for (let i = 0; i <= n; i++) val[j].push(f({ x: b.x0 + i * dx, y: b.y0 + j * dy }) - level);
  }
  const out: [Vec, Vec][] = [];
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = b.x0 + i * dx;
      const y = b.y0 + j * dy;
      const [v0, v1, v2, v3] = [val[j][i], val[j][i + 1], val[j + 1][i + 1], val[j + 1][i]];
      const cross: Vec[] = [];
      const edge = (va: number, vb: number, point: (t: number) => Vec) => {
        if (va < 0 !== vb < 0) cross.push(point(Number.isFinite(va - vb) ? va / (va - vb) : 0.5));
      };
      edge(v0, v1, (t) => ({ x: x + t * dx, y }));
      edge(v1, v2, (t) => ({ x: x + dx, y: y + t * dy }));
      edge(v3, v2, (t) => ({ x: x + t * dx, y: y + dy }));
      edge(v0, v3, (t) => ({ x, y: y + t * dy }));
      if (cross.length === 2) out.push([cross[0], cross[1]]);
      // A saddle cell has four crossings: pair bottom with right and top with left.
      else if (cross.length === 4) out.push([cross[0], cross[1]], [cross[2], cross[3]]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- flux

export interface Sphere {
  x: number;
  y: number;
  r: number;
}

/** Gauss's law: flux through the closed surface is the enclosed charge over eps0. */
export const enclosedCharge = (charges: Charge[], s: Sphere): number =>
  charges.reduce((q, c) => (Math.hypot(c.x - s.x, c.y - s.y) < s.r ? q + c.q : q), 0);

export const gaussFlux = (charges: Charge[], s: Sphere): number => enclosedCharge(charges, s) / EPS0;

/** Gap between the surface and the nearest charge, as a fraction of the radius. */
export const surfaceGap = (charges: Charge[], s: Sphere): number =>
  Math.min(Infinity, ...charges.map((c) => Math.abs(Math.hypot(c.x - s.x, c.y - s.y) - s.r) / s.r));

/**
 * Flux by adding up E . dA over patches of the whole sphere (in 3D), without using Gauss's law.
 * Midpoint rule in cos(theta) and phi, so every patch has the same area. Needs the charges well
 * away from the surface (see surfaceGap).
 */
export function patchFlux(charges: Charge[], s: Sphere, n = 120): number {
  const dA = (4 * Math.PI * s.r * s.r) / (n * 2 * n);
  let flux = 0;
  for (let i = 0; i < n; i++) {
    const cz = -1 + (2 * (i + 0.5)) / n;
    const rho = Math.sqrt(1 - cz * cz);
    for (let j = 0; j < 2 * n; j++) {
      const phi = (Math.PI * (j + 0.5)) / n;
      const nx = rho * Math.cos(phi);
      const ny = rho * Math.sin(phi);
      for (const c of charges) {
        const dx = s.x + s.r * nx - c.x;
        const dy = s.y + s.r * ny - c.y;
        const dz = s.r * cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        flux += ((K * c.q * (dx * nx + dy * ny + dz * cz)) / (d2 * Math.sqrt(d2))) * dA;
      }
    }
  }
  return flux;
}
