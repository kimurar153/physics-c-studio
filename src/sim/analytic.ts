// Closed form circuit responses, used to check the simulator and drawn as theory curves on the
// scope. All start from rest (capacitor uncharged, inductor current zero) unless noted. No React.

/** RC charging: capacitor voltage V(1 - e^(-t/RC)). */
export const rcCharge = (t: number, V: number, R: number, C: number): number => V * (1 - Math.exp(-t / (R * C)));

/** RC discharge from V0: V0 e^(-t/RC). */
export const rcDischarge = (t: number, V0: number, R: number, C: number): number => V0 * Math.exp(-t / (R * C));

/** RL rise: current (V/R)(1 - e^(-tR/L)). */
export const rlRise = (t: number, V: number, R: number, L: number): number => (V / R) * (1 - Math.exp((-t * R) / L));

/**
 * Series RLC driven by a step V at t = 0: capacitor voltage.
 * alpha = R/2L, w0 = 1/sqrt(LC). Handles under, critical, and over damping.
 */
export function rlcStepVc(t: number, V: number, R: number, L: number, C: number): number {
  const alpha = R / (2 * L);
  const w0 = 1 / Math.sqrt(L * C);
  const d = alpha * alpha - w0 * w0;
  const rel = Math.abs(d) / (w0 * w0);
  if (rel < 1e-9) {
    // Critically damped
    return V * (1 - Math.exp(-alpha * t) * (1 + alpha * t));
  }
  if (d < 0) {
    const wd = Math.sqrt(-d);
    return V * (1 - Math.exp(-alpha * t) * (Math.cos(wd * t) + (alpha / wd) * Math.sin(wd * t)));
  }
  const s1 = -alpha + Math.sqrt(d);
  const s2 = -alpha - Math.sqrt(d);
  return V * (1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2));
}

/** Series RLC step response: loop current i = C dVc/dt. */
export function rlcStepCurrent(t: number, V: number, R: number, L: number, C: number): number {
  const alpha = R / (2 * L);
  const w0 = 1 / Math.sqrt(L * C);
  const d = alpha * alpha - w0 * w0;
  const rel = Math.abs(d) / (w0 * w0);
  if (rel < 1e-9) return (V / L) * t * Math.exp(-alpha * t);
  if (d < 0) {
    const wd = Math.sqrt(-d);
    return (V / (wd * L)) * Math.exp(-alpha * t) * Math.sin(wd * t);
  }
  const s1 = -alpha + Math.sqrt(d);
  const s2 = -alpha - Math.sqrt(d);
  return (V / (L * (s1 - s2))) * (Math.exp(s1 * t) - Math.exp(s2 * t));
}
