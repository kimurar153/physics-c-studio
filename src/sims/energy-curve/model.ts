// A particle moving along x in a potential energy curve U(x). No React here.
//
// The force is F = -dU/dx, written out exactly for each curve. The motion has no closed form for
// most curves, so it is stepped with RK4, and tests check that the total energy stays put. Turning
// points (where U = E) are found by bisection on the exact U.

export interface Curve {
  name: string;
  /** Range of x shown, m. */
  x0: number;
  x1: number;
  U: (x: number) => number;
  F: (x: number) => number;
}

/** A 1 kg particle on each curve. */
export const MASS = 1;

export const CURVES = {
  /** U = k x^2 / 2 with k = 8 N/m. */
  spring: { name: 'Spring', x0: -2, x1: 2, U: (x: number) => 4 * x * x, F: (x: number) => -8 * x },
  /** U = U0 ((x/a)^2 - 1)^2 with U0 = 2 J and a = 1 m: two valleys at x = ±1 m and a 2 J hill at 0. */
  'double-well': {
    name: 'Double well',
    x0: -1.8,
    x1: 1.8,
    U: (x: number) => 2 * (x * x - 1) ** 2,
    F: (x: number) => -8 * x * (x * x - 1),
  },
  /**
   * Morse curve for a bond, U = D (1 - e^(-(x - r0)/w))^2 - D with D = 3 J, r0 = 1 m, w = 0.4 m.
   * A valley of depth 3 J at 1 m, a steep wall when pushed closer, and U -> 0 far away.
   */
  bond: {
    name: 'Bond',
    x0: 0.55,
    x1: 4,
    U: (x: number) => 3 * (1 - Math.exp(-(x - 1) / 0.4)) ** 2 - 3,
    F: (x: number) => {
      const e = Math.exp(-(x - 1) / 0.4);
      return (-2 * 3 * (1 - e) * e) / 0.4;
    },
  },
} satisfies Record<string, Curve>;

export type CurveId = keyof typeof CURVES;

export interface Particle {
  x: number;
  v: number;
}

export const energy = (c: Curve, p: Particle): number => c.U(p.x) + (MASS * p.v * p.v) / 2;

/** One RK4 step of m dv/dt = F(x). */
export function rk4(c: Curve, p: Particle, h: number): Particle {
  const a = (x: number) => c.F(x) / MASS;
  const k1x = p.v;
  const k1v = a(p.x);
  const k2x = p.v + (h / 2) * k1v;
  const k2v = a(p.x + (h / 2) * k1x);
  const k3x = p.v + (h / 2) * k2v;
  const k3v = a(p.x + (h / 2) * k2x);
  const k4x = p.v + h * k3v;
  const k4v = a(p.x + h * k3x);
  return { x: p.x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), v: p.v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v) };
}

/**
 * The motion from `start`, sampled every `every` seconds up to `tEnd`, or until the particle leaves
 * [x0, x1] (by default the curve's range). Stepped at h = every / 10.
 */
export function trajectory(c: Curve, start: Particle, tEnd: number, every = 0.01, x0 = c.x0, x1 = c.x1): Particle[] {
  const out = [start];
  let p = start;
  const h = every / 10;
  for (let n = 1; n * every <= tEnd + 1e-12; n++) {
    for (let k = 0; k < 10; k++) p = rk4(c, p, h);
    out.push(p);
    if (p.x < x0 || p.x > x1) break;
  }
  return out;
}

/**
 * The turning point reached by moving from x in direction dir (+1 or -1) with total energy E: the
 * first place U = E. The search goes on past the range shown, as far again as five times its
 * width; null means U stays below E all that way, so the particle escapes.
 */
export function turningPoint(c: Curve, E: number, x: number, dir: 1 | -1): number | null {
  const reach = 5 * (c.x1 - c.x0);
  const end = dir > 0 ? c.x1 + reach : c.x0 - reach;
  const n = 20000;
  const dx = (end - x) / n;
  let a = x;
  if (c.U(a) > E) return null;
  // Uphill along the direction of travel means a force pointing back: -F dir > 0.
  const uphill = (p: number) => -c.F(p) * dir > 0;
  for (let k = 1; k <= n; k++) {
    const b = x + k * dx;
    // A hilltop between two steps that just reaches E would be stepped over. Find its peak.
    if (c.U(b) < E && uphill(a) && !uphill(b)) {
      let [lo, hi] = [a, b];
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (uphill(mid)) lo = mid;
        else hi = mid;
      }
      const peak = (lo + hi) / 2;
      if (c.U(peak) >= E - 1e-12 * (1 + Math.abs(E))) return peak;
    }
    if (c.U(b) >= E) {
      let [lo, hi] = [a, b];
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (c.U(mid) >= E) hi = mid;
        else lo = mid;
      }
      return (lo + hi) / 2;
    }
    a = b;
  }
  return null;
}
