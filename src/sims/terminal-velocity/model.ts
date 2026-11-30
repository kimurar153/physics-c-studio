// An object falling with a drag force proportional to its speed. No React here.
//
// Down is positive. With weight m g and drag b v:
//
//   m dv/dt = m g - b v
//
// so v(t) = vt + (v0 - vt) e^(-t/tau), with terminal speed vt = m g / b and tau = m / b, and the
// distance fallen is y(t) = vt t + (v0 - vt) tau (1 - e^(-t/tau)). The exact solution.

export interface Faller {
  /** Mass, kg. */
  m: number;
  /** Drag constant, kg/s (drag = b v). */
  b: number;
  /** Starting speed, downward, m/s. */
  v0: number;
  /** Free fall acceleration, m/s^2. */
  g: number;
}

export const terminalSpeed = ({ m, b, g }: Faller): number => (m * g) / b;
export const timeConstant = ({ m, b }: Faller): number => m / b;

export interface Fall {
  /** Distance fallen, m. */
  y: number;
  /** Speed, downward, m/s. */
  v: number;
  /** Acceleration, downward, m/s^2. */
  a: number;
  weight: number;
  drag: number;
}

export function fallAt(f: Faller, t: number): Fall {
  const vt = terminalSpeed(f);
  const tau = timeConstant(f);
  const e = Math.exp(-t / tau);
  const v = vt + (f.v0 - vt) * e;
  const y = vt * t + (f.v0 - vt) * tau * (1 - e);
  const drag = f.b * v;
  return { y, v, a: (f.m * f.g - drag) / f.m, weight: f.m * f.g, drag };
}
