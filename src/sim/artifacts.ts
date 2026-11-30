// Readings that are not physical numbers. No React here.
//
// Only asked while diagnose reports a problem in UNBOUNDED_CODES (an ideal part doing the
// impossible). Each mode uses the test that is provably right for it:
//
//   Time mode  re-solve the present moment with a 10x smaller step (Simulation.finerInstant).
//              Artifacts like i = C V / h and V = L di / h scale as 1/h and grow about 10x;
//              real readings converge as h -> 0, so they never double. A floor relative to the
//              largest real-looking reading keeps round-off near zero from counting.
//   DC         flag readings far past the DC limits in bounds.ts. Those catch nodes held only
//              by the solver's leakage conductance (a stuck current source at I / GMIN).
//
// The voltage across a stuck current source is flagged outright: its own warning says that
// voltage is meaningless, even when it happens to come out small.
//
// Known limitation: in Time mode, if the solver's leakage conductance outweighs an inductor's
// h/L (time constants about 10^7 apart on one board), a spark voltage stops scaling with h and
// is not flagged, though the spark warning still shows.

import { beyond, dcBounds } from './bounds';
import type { Problem } from './diagnose';
import { keyOf } from './solver';
import type { CircuitElement, SolveResult } from './types';
import { wireCurrents } from './wires';

/** Ids of parts whose voltage or current reading is not a physical number. */
export interface Artifacts {
  v: Set<string>;
  i: Set<string>;
  /** Grid points ("x,y") on nodes whose voltage is not physical (see stuckPoints). */
  nodes: Set<string>;
}

export const noArtifacts = (): Artifacts => ({ v: new Set(), i: new Set(), nodes: new Set() });

class DSU {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    return r;
  }
  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/**
 * Grid points on nodes that a stuck current source (from a noPath or seriesSources problem)
 * drives, but that have no conducting path to ground once current sources are left out. The
 * solver holds such nodes only by its leakage conductance, at about I / GMIN. Conducting parts
 * are resistors, bulbs, batteries, ammeters, inductors, and in Time mode capacitors; open
 * switches and voltmeters do not conduct.
 */
export function stuckPoints(elements: CircuitElement[], problems: Problem[], mode: 'dc' | 'tran'): Set<string> {
  const stuck = new Set<string>();
  const sourceIds = new Set(
    problems.filter((p) => p.code === 'noPath' || p.code === 'seriesSources').flatMap((p) => p.parts),
  );
  const sources = elements.filter((e) => e.type === 'I' && sourceIds.has(e.id));
  if (!sources.length) return stuck;

  const node = new DSU();
  for (const e of elements) {
    node.find(keyOf(e.a));
    node.find(keyOf(e.b));
    if (e.type === 'W' || (e.type === 'SW' && e.closed)) node.union(keyOf(e.a), keyOf(e.b));
  }
  const grounds = elements.filter((e) => e.type === 'GND');
  for (const g of grounds.slice(1)) node.union(keyOf(grounds[0].a), keyOf(g.a));

  const path = new DSU();
  const conducts = (e: CircuitElement) =>
    e.type === 'R' || e.type === 'B' || e.type === 'V' || e.type === 'AM' || e.type === 'L' || (e.type === 'C' && mode === 'tran');
  for (const e of elements) if (conducts(e)) path.union(node.find(keyOf(e.a)), node.find(keyOf(e.b)));
  const rootOf = (p: CircuitElement['a']) => path.find(node.find(keyOf(p)));

  // The 0 V reference: the ground, or (as the solver does) the − end of the first battery.
  const firstV = elements.find((e) => e.type === 'V');
  const ref = grounds.length ? rootOf(grounds[0].a) : firstV ? rootOf(firstV.b) : null;
  if (ref === null) return stuck;

  const stuckRoots = new Set<string>();
  for (const s of sources) for (const p of [s.a, s.b]) if (rootOf(p) !== ref) stuckRoots.add(rootOf(p));
  for (const e of elements) for (const p of [e.a, e.b]) if (stuckRoots.has(rootOf(p))) stuck.add(keyOf(p));
  return stuck;
}

/** Growth smaller than this fraction of the largest reading of its kind is round-off. */
const GROWTH_FLOOR = 1e-6;

/** A Time mode re-solve of the same moment with a smaller step, and that step. */
export interface FinerSolve {
  result: SolveResult;
  h: number;
}

export function findArtifacts(
  elements: CircuitElement[],
  now: SolveResult,
  problems: Problem[],
  finer?: FinerSolve,
): Artifacts {
  const out = noArtifacts();
  if (!now.ok) return out;
  const wNow = wireCurrents(elements, now);
  const parts = elements.filter((e) => e.type !== 'GND');
  const vOf = (r: SolveResult, id: string) => r.elV[id];
  const iOf = (r: SolveResult, w: Record<string, number>, id: string) => r.elI[id] ?? w[id];

  if (finer) {
    if (!finer.result.ok) return out;
    const f = finer.result;
    const wFiner = wireCurrents(elements, f);
    const scaleV = Math.max(1e-12, ...parts.map((e) => Math.abs(vOf(now, e.id) ?? 0)));
    const scaleI = Math.max(1e-15, ...parts.map((e) => Math.abs(iOf(now, wNow, e.id) ?? 0)));
    // Smallest capacitance and inductance on the board. Using the smallest (not the total) keeps
    // a small capacitor's spike visible next to a large one: 9 V across 1 nF is still a spike when
    // a 1 mF capacitor sits elsewhere.
    const minOf = (t: CircuitElement['type']) => {
      const vals = elements.filter((e) => e.type === t && e.value > 0).map((e) => e.value);
      return vals.length ? Math.min(...vals) : 0;
    };
    const minC = minOf('C');
    const minL = minOf('L');
    const grew = (x: number | null | undefined, y: number | null | undefined) =>
      x != null && y != null && Math.abs(y) > 2 * Math.abs(x);
    // A capacitor's current is (C/h) dV, so even round-off in its voltage (1e-16 of it) grows as
    // 1/h. Convert the growth back to the voltage jump it implies, dI h / C: a real artifact
    // implies a real jump, round-off implies almost none (even divided by the smallest C, unless
    // capacitances differ by about 10^10). Inductor voltages likewise: dV h / L.
    const currentArtifact = (x: number, y: number) => {
      const change = Math.abs(y - x);
      const aboveRoundOff = change > GROWTH_FLOOR * scaleI;
      const impliedVoltageJump = minC === 0 ? Infinity : (change * finer.h) / minC;
      return aboveRoundOff && impliedVoltageJump > GROWTH_FLOOR * scaleV;
    };
    const voltageArtifact = (x: number, y: number) => {
      const change = Math.abs(y - x);
      const aboveRoundOff = change > GROWTH_FLOOR * scaleV;
      const impliedCurrentJump = minL === 0 ? Infinity : (change * finer.h) / minL;
      return aboveRoundOff && impliedCurrentJump > GROWTH_FLOOR * scaleI;
    };
    for (const e of parts) {
      const vn = vOf(now, e.id);
      const vf = vOf(f, e.id);
      if (grew(vn, vf) && voltageArtifact(vn!, vf!)) out.v.add(e.id);
      const inow = iOf(now, wNow, e.id);
      const ifin = iOf(f, wFiner, e.id);
      if (grew(inow, ifin) && currentArtifact(inow!, ifin!)) out.i.add(e.id);
    }
  } else {
    const lim = dcBounds(elements);
    for (const e of parts) {
      if (beyond(vOf(now, e.id), lim.v)) out.v.add(e.id);
      if (beyond(iOf(now, wNow, e.id), lim.i)) out.i.add(e.id);
    }
  }

  // Nodes held up only by the solver's leakage conductance around a stuck current source. Their
  // voltage is I / GMIN whatever the step, so neither test above sees it in Time mode. Found from
  // the wiring instead, which works the same in both modes.
  out.nodes = stuckPoints(elements, problems, finer ? 'tran' : 'dc');
  for (const e of parts) {
    if (!out.nodes.has(keyOf(e.a)) && !out.nodes.has(keyOf(e.b))) continue;
    // Its current has nowhere to go, so whatever the solver shows is just the leakage split.
    out.i.add(e.id);
    // A wire or closed switch has 0 V across it by definition, and that 0 V is real.
    if (e.type !== 'W' && !(e.type === 'SW' && e.closed)) out.v.add(e.id);
  }
  for (const p of problems) {
    if (p.code !== 'noPath' && p.code !== 'seriesSources') continue;
    for (const id of p.parts) out.v.add(id);
  }
  return out;
}
