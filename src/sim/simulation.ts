// Transient simulation driver: simulated clock, state, and scope samples. No React here.
//
// Each displayed step of length dt is taken as SUBSTEPS backward Euler solver steps of dt/SUBSTEPS.
// That keeps the RLC preset within 0.5% of its analytic curve (one solver step per dt drifts
// about 0.8% because backward Euler adds numerical damping), without changing solver math.

import { emptyState, solveCircuit } from './solver';
import type { CircuitElement, SolveResult, TransientState } from './types';
import { wireCurrents } from './wires';

/** Solver substeps per displayed step for presets. Edited circuits may use more (autoSubsteps). */
export const SUBSTEPS = 4;
/** When the scope buffer passes this many points, every other point is dropped. */
export const MAX_SAMPLES = 4000;
export const MAX_PROBES = 3;

export type Quantity = 'V' | 'I';

/** instant() solves with a step this fraction of dt: small enough to act as "right now". */
export const INSTANT_FACTOR = 1e-6;

export interface Probe {
  id: string;
  q: Quantity;
}

export interface Samples {
  t: number[];
  /** One array per probe, aligned with t. null where the probe did not exist yet. */
  ys: (number | null)[][];
}

export const sameProbe = (p: Probe, q: Probe) => p.id === q.id && p.q === q.q;

/** Value a probe reads from a solve result. Wires and switches use KCL wire currents. */
export function probeValue(elements: CircuitElement[], r: SolveResult, probe: Probe, wireI?: Record<string, number>): number | null {
  if (!r.ok) return null;
  if (probe.q === 'V') return r.elV[probe.id] ?? null;
  const i = r.elI[probe.id];
  if (i !== null && i !== undefined) return i;
  const w = wireI ?? wireCurrents(elements, r);
  return w[probe.id] ?? null;
}

export class Simulation {
  t = 0;
  state: TransientState = emptyState();
  dt: number;
  /** Backward Euler solver steps per displayed step. */
  substeps = SUBSTEPS;
  probes: Probe[] = [];
  samples: Samples = { t: [], ys: [] };
  /** Set when the last step could not be solved. */
  error = false;
  /** Largest resistor, bulb, or inductor current seen since reset. Current dots are scaled to it. */
  peakI = 0;

  constructor(dt = 1e-3) {
    this.dt = dt;
  }

  /** Back to t = 0 with uncharged capacitors and zero inductor current. Keeps the probes. */
  reset(dt = this.dt): void {
    this.dt = dt;
    this.t = 0;
    this.state = emptyState();
    this.error = false;
    this.peakI = 0;
    this.samples = { t: [], ys: this.probes.map(() => []) };
  }

  /**
   * Change the step size mid run. The stored state (capacitor voltages, inductor currents) does
   * not depend on the step, so the run simply continues with the new one.
   */
  setDt(dt: number, substeps = this.substeps): void {
    this.dt = dt;
    this.substeps = substeps;
  }

  /** Change which quantities are recorded, keeping history for probes that stay. */
  setProbes(probes: Probe[]): void {
    const next = probes.slice(0, MAX_PROBES);
    const n = this.samples.t.length;
    this.samples.ys = next.map((p) => {
      const old = this.probes.findIndex((q) => sameProbe(p, q));
      return old >= 0 ? this.samples.ys[old] : new Array<number | null>(n).fill(null);
    });
    this.probes = next;
  }

  /**
   * Solve the circuit as it is right now, given the stored capacitor voltages and inductor
   * currents. Uses a vanishing time step, so capacitors act as fixed voltages and inductors as
   * fixed currents. At t = 0 that means an uncharged capacitor is a short and an inductor is open.
   */
  instant(elements: CircuitElement[]): SolveResult {
    return solveCircuit(elements, { mode: 'tran', dt: this.dt * INSTANT_FACTOR, state: this.state });
  }

  /**
   * The same moment as instant(), solved with a step 10 times smaller. Used by findArtifacts
   * (artifacts.ts): readings like i = C V / h or V = L di / h grow about 10 times between the two,
   * while real readings converge.
   */
  finerInstant(elements: CircuitElement[]): { result: SolveResult; h: number } {
    const h = this.dt * INSTANT_FACTOR * 0.1;
    return { result: solveCircuit(elements, { mode: 'tran', dt: h, state: this.state }), h };
  }

  /** Advance n displayed steps. Records one scope sample per step. Returns the last result. */
  step(elements: CircuitElement[], n = 1): SolveResult | null {
    if (this.samples.t.length === 0) this.record(elements, this.instant(elements));
    const h = this.dt / this.substeps;
    let r: SolveResult | null = null;
    for (let k = 0; k < n; k++) {
      for (let s = 0; s < this.substeps; s++) {
        r = solveCircuit(elements, { mode: 'tran', dt: h, state: this.state });
        if (!r.ok) {
          this.error = true;
          return r;
        }
        this.state = r.newState;
      }
      this.error = false;
      // Round to 12 significant digits so the clock does not collect round off (0.1 + 0.2 ...).
      // This would stall only once t/dt passed about 1e11 steps, far beyond any real run.
      this.t = Number((this.t + this.dt).toPrecision(12));
      this.record(elements, r!);
    }
    return r;
  }

  private record(elements: CircuitElement[], r: SolveResult): void {
    if (r.ok) {
      // Resistors, bulbs, and inductors only: their currents are always finite and real. A battery
      // straight across a capacitor spikes to C V / h for one step, and counting that would slow
      // every real dot to a stop for the rest of the run.
      for (const e of elements) {
        if (e.type !== 'R' && e.type !== 'B' && e.type !== 'L') continue;
        const i = r.elI[e.id];
        if (i !== null && Number.isFinite(i)) this.peakI = Math.max(this.peakI, Math.abs(i));
      }
    }
    const needWires = this.probes.some((p) => p.q === 'I' && (r.elI[p.id] === null || r.elI[p.id] === undefined));
    const wireI = needWires && r.ok ? wireCurrents(elements, r) : undefined;
    this.samples.t.push(this.t);
    this.probes.forEach((p, i) => this.samples.ys[i].push(probeValue(elements, r, p, wireI)));
    if (this.samples.t.length > MAX_SAMPLES) {
      const keep = <T>(arr: T[]) => arr.filter((_, i) => i % 2 === 0 || i === arr.length - 1);
      this.samples = { t: keep(this.samples.t), ys: this.samples.ys.map(keep) };
    }
  }
}
