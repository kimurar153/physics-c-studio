// An Atwood machine whose pulley has mass. No React here.
//
// Two blocks hang from a light string over a pulley that is a uniform disk (I = M R^2 / 2). The
// string does not slip, so the pulley turns with alpha = a / R and the tensions on the two sides
// differ. Taking block 2 moving down as positive:
//
//   m2 g - T2 = m2 a,   T1 - m1 g = m1 a,   (T2 - T1) R = I a / R
//
// so a = (m2 - m1) g / (m1 + m2 + I / R^2). For a disk I / R^2 = M / 2, whatever the radius.
// No friction in the axle. Starting from rest, d = a t^2 / 2.

export interface Atwood {
  m1: number;
  m2: number;
  /** Pulley mass, kg. */
  M: number;
  /** Pulley radius, m. */
  R: number;
  g: number;
}

export const pulleyInertia = ({ M, R }: Atwood): number => (M * R * R) / 2;

export const acceleration = (s: Atwood): number => ((s.m2 - s.m1) * s.g) / (s.m1 + s.m2 + pulleyInertia(s) / (s.R * s.R));

export function tensions(s: Atwood): { T1: number; T2: number } {
  const a = acceleration(s);
  return { T1: s.m1 * (s.g + a), T2: s.m2 * (s.g - a) };
}

export interface AtwoodState {
  /** Distance block 2 has moved down (block 1 moves up the same), m. */
  d: number;
  v: number;
  /** Pulley angle turned and angular speed, rad and rad/s. */
  angle: number;
  omega: number;
  /** Kinetic energy of the blocks, of the pulley, and gravitational energy released, J. */
  blocksKE: number;
  pulleyKE: number;
  released: number;
}

export function atwoodAt(s: Atwood, t: number): AtwoodState {
  const a = acceleration(s);
  const d = (a * t * t) / 2;
  const v = a * t;
  const omega = v / s.R;
  return {
    d,
    v,
    angle: d / s.R,
    omega,
    blocksKE: ((s.m1 + s.m2) * v * v) / 2,
    pulleyKE: (pulleyInertia(s) * omega * omega) / 2,
    released: (s.m2 - s.m1) * s.g * d,
  };
}

/** Time for the blocks to move `dist` meters, or Infinity if they balance. */
export const timeToMove = (s: Atwood, dist: number): number => {
  const a = Math.abs(acceleration(s));
  return a === 0 ? Infinity : Math.sqrt((2 * dist) / a);
};
