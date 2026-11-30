// A mass on a spring, and pendulums at any amplitude. No React here.
//
// Spring: x = A cos(w t) with w = sqrt(k / m), exact.
//
// Pendulum: theta'' = -w0^2 sin(theta). For a simple pendulum w0^2 = g / L; for a uniform rod
// swinging about one end, I = m L^2 / 3 and the center of mass is L / 2 from the pivot, so
// w0^2 = m g (L/2) / I = 3 g / (2 L). For small angles sin(theta) ~ theta and the period is
// T0 = 2 pi / w0. At any amplitude the exact period is T0 / AGM(1, cos(theta0 / 2)), where AGM is
// the arithmetic-geometric mean (this is the complete elliptic integral). The motion itself is
// stepped with RK4 over one period and repeats after that.

export interface Spring {
  m: number;
  k: number;
  /** Amplitude, m. */
  A: number;
}

export const springOmega = ({ m, k }: Spring): number => Math.sqrt(k / m);
export const springPeriod = (s: Spring): number => (2 * Math.PI) / springOmega(s);

export function springAt(s: Spring, t: number) {
  const w = springOmega(s);
  const x = s.A * Math.cos(w * t);
  const v = -s.A * w * Math.sin(w * t);
  return { x, v, a: -w * w * x, K: (s.m * v * v) / 2, U: (s.k * x * x) / 2 };
}

export type PendulumKind = 'simple' | 'rod';

export interface Pendulum {
  kind: PendulumKind;
  /** Length of the string, or of the rod, m. */
  L: number;
  /** Mass, kg. */
  m: number;
  /** Release angle, degrees, released from rest. */
  angle: number;
  g: number;
}

export const naturalOmega = ({ kind, L, g }: Pendulum): number => Math.sqrt(kind === 'simple' ? g / L : (3 * g) / (2 * L));

export const smallAnglePeriod = (p: Pendulum): number => (2 * Math.PI) / naturalOmega(p);

export function agm(a: number, b: number): number {
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return (a + b) / 2;
}

export const exactPeriod = (p: Pendulum): number => smallAnglePeriod(p) / agm(1, Math.cos((p.angle * Math.PI) / 360));

/** Moment of inertia about the pivot, kg m^2. */
export const pivotInertia = ({ kind, L, m }: Pendulum): number => (kind === 'simple' ? m * L * L : (m * L * L) / 3);
/** Distance from the pivot to the center of mass, m. */
export const pivotToCenter = ({ kind, L }: Pendulum): number => (kind === 'simple' ? L : L / 2);

/** theta (rad) and omega (rad/s) at time t, from rest at the release angle. */
export function pendulumAt(p: Pendulum, t: number, steps = 2000) {
  const w2 = naturalOmega(p) ** 2;
  const T = exactPeriod(p);
  const s = ((t % T) + T) % T;
  let th = (p.angle * Math.PI) / 180;
  let om = 0;
  const h = s / steps;
  const f = (x: number) => -w2 * Math.sin(x);
  for (let n = 0; n < steps && h > 0; n++) {
    const k1t = om;
    const k1o = f(th);
    const k2t = om + (h / 2) * k1o;
    const k2o = f(th + (h / 2) * k1t);
    const k3t = om + (h / 2) * k2o;
    const k3o = f(th + (h / 2) * k2t);
    const k4t = om + h * k3o;
    const k4o = f(th + h * k3t);
    th += (h / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
    om += (h / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
  }
  const I = pivotInertia(p);
  const d = pivotToCenter(p);
  return { theta: th, omega: om, K: (I * om * om) / 2, U: p.m * p.g * d * (1 - Math.cos(th)) };
}

/** The small-angle approximation: theta0 cos(w0 t). */
export const smallAngleTheta = (p: Pendulum, t: number): number => ((p.angle * Math.PI) / 180) * Math.cos(naturalOmega(p) * t);
