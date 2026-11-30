// A charged particle in a uniform magnetic field perpendicular to its motion. No React here.
// Non-relativistic. The motion is evaluated from its exact solution, so it never drifts.
//
// Axes: x right, y up, z out of the page. B is along z: positive out of the page.

export interface Particle {
  /** Charge, C (signed). */
  q: number;
  /** Mass, kg. */
  m: number;
  /** Speed, m/s. It starts along +x at the origin. */
  v: number;
  /** Field, T (positive out of the page). */
  B: number;
}

/** r = m v / |q| B. Infinite with no field. */
export const orbitRadius = ({ q, m, v, B }: Particle): number => (m * v) / Math.abs(q * B);

/** T = 2 pi m / |q| B, whatever the speed. */
export const orbitPeriod = ({ q, m, B }: Particle): number => (2 * Math.PI * m) / Math.abs(q * B);

/** |F| = |q| v B for v perpendicular to B. */
export const magneticForce = ({ q, v, B }: Particle): number => Math.abs(q * v * B);

export interface Motion {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Exact motion from F = q v x B: the velocity turns at the signed rate w = -qB/m (a positive
 * charge in a field out of the page turns clockwise), and the position is its integral.
 */
export function motion(p: Particle, t: number): Motion {
  const w = -(p.q * p.B) / p.m;
  if (w === 0) return { x: p.v * t, y: 0, vx: p.v, vy: 0 };
  const a = w * t;
  return {
    x: (p.v / w) * Math.sin(a),
    y: (p.v / w) * (1 - Math.cos(a)),
    vx: p.v * Math.cos(a),
    vy: p.v * Math.sin(a),
  };
}
