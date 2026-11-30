// Two carts on a level, frictionless track. No React here.
//
// The collision is described by the coefficient of restitution e: the speed they separate with is
// e times the speed they close with. e = 1 is elastic, e = 0 perfectly inelastic (they stick).
// Momentum is conserved for every e:
//
//   u1 = (m1 v1 + m2 v2 + m2 e (v2 - v1)) / (m1 + m2)
//   u2 = (m1 v1 + m2 v2 + m1 e (v1 - v2)) / (m1 + m2)

export interface Carts {
  m1: number;
  m2: number;
  /** Velocities before the collision, m/s (+ is to the right). Cart 1 starts on the left. */
  v1: number;
  v2: number;
  /** Coefficient of restitution, 0 to 1. */
  e: number;
}

export function afterCollision({ m1, m2, v1, v2, e }: Carts): { u1: number; u2: number } {
  const p = m1 * v1 + m2 * v2;
  return { u1: (p + m2 * e * (v2 - v1)) / (m1 + m2), u2: (p + m1 * e * (v1 - v2)) / (m1 + m2) };
}

export const momentum = (m1: number, v1: number, m2: number, v2: number) => m1 * v1 + m2 * v2;
export const kinetic = (m1: number, v1: number, m2: number, v2: number) => (m1 * v1 * v1 + m2 * v2 * v2) / 2;
export const centerOfMassVelocity = ({ m1, m2, v1, v2 }: Carts) => (m1 * v1 + m2 * v2) / (m1 + m2);

/** When the gap between the carts closes, or Infinity if cart 1 is not catching up. */
export const collisionTime = (gap: number, v1: number, v2: number): number => (v1 > v2 ? gap / (v1 - v2) : Infinity);

/**
 * Left edges of both carts at time t. Cart 1's left edge starts at x1 and cart 2's at x2, and each
 * cart is `width` long, so they touch when x1 + width = x2.
 */
export function positionsAt(c: Carts, x1: number, x2: number, width: number, t: number) {
  const tc = collisionTime(x2 - x1 - width, c.v1, c.v2);
  if (t <= tc) return { x1: x1 + c.v1 * t, x2: x2 + c.v2 * t, after: false };
  const { u1, u2 } = afterCollision(c);
  const a = x1 + c.v1 * tc;
  const b = x2 + c.v2 * tc;
  return { x1: a + u1 * (t - tc), x2: b + u2 * (t - tc), after: true };
}

/**
 * When the run should stop: the first time either cart reaches an end of a track from 0 to `track`,
 * or `max` if neither does. Checked every millisecond.
 */
export function runEnd(c: Carts, x1: number, x2: number, width: number, track: number, max: number): number {
  for (let t = 0; t <= max; t += 1e-3) {
    const p = positionsAt(c, x1, x2, width, t);
    if (p.x1 < 0 || p.x2 + width > track) return t;
  }
  return max;
}
