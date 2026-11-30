// A conducting rod sliding on rails in a uniform magnetic field. No React here.
//
// The rod (length L between the rails, mass m) closes a loop of resistance R. A constant force F
// pulls it along +x. Moving at v it makes EMF = B L v, so a current BLv/R flows, and the field
// pushes back with B I L = B^2 L^2 v / R:
//
//   m dv/dt = F - (B^2 L^2 / R) v
//
// so v(t) = vt + (v0 - vt) e^(-t/tau) with tau = mR/(BL)^2 and terminal speed vt = FR/(BL)^2.
// Everything below is the exact solution. No friction, and the loop's own inductance is ignored.

export interface Rod {
  /** Field, T (perpendicular to the rails' plane). */
  B: number;
  /** Rod length between the rails, m. */
  L: number;
  /** Loop resistance, ohms. */
  R: number;
  /** Rod mass, kg. */
  m: number;
  /** Constant applied force, N. */
  F: number;
  /** Starting speed, m/s. */
  v0: number;
}

export const timeConstant = ({ B, L, R, m }: Rod): number => (m * R) / (B * B * L * L);

/** Infinite with no field and a force; the rod would never stop speeding up. */
export const terminalSpeed = ({ B, L, R, F }: Rod): number => (F === 0 ? 0 : (F * R) / (B * B * L * L));

export interface RodState {
  x: number;
  v: number;
  emf: number;
  /** Induced current, A. */
  I: number;
  /** Magnetic drag, N (opposes the motion). */
  drag: number;
  /** Energies since t = 0, J. Work done = gain in kinetic energy + heat. */
  work: number;
  kinetic: number;
  heat: number;
}

export function rodState(r: Rod, t: number): RodState {
  const BL = r.B * r.L;
  let x: number;
  let v: number;
  let v2: number; // integral of v^2 dt
  if (BL === 0) {
    const a = r.F / r.m;
    v = r.v0 + a * t;
    x = r.v0 * t + 0.5 * a * t * t;
    v2 = 0; // unused: no field, no heat
  } else {
    const tau = timeConstant(r);
    const vt = terminalSpeed(r);
    const u = r.v0 - vt;
    const s = -Math.expm1(-t / tau); // 1 - e^(-t/tau)
    const s2 = -Math.expm1((-2 * t) / tau);
    v = vt + u * (1 - s);
    x = vt * t + u * tau * s;
    v2 = vt * vt * t + 2 * vt * u * tau * s + 0.5 * u * u * tau * s2;
  }
  const emf = BL * v;
  const I = emf / r.R;
  return { x, v, emf, I, drag: BL * I, work: r.F * x, kinetic: 0.5 * r.m * v * v, heat: ((BL * BL) / r.R) * v2 };
}
