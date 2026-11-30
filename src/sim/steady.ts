// DC steady state, with capacitors sharing charge correctly. No React here.
//
// In DC a capacitor is open, so a node reached only through capacitors has nothing but the
// solver's leakage conductance (GMIN) to set its voltage: two capacitors in series always split
// 2 : 1 whatever their values. This wraps solveCircuit (whose math is unchanged) and moves such
// nodes to where charge conservation puts them.
//
// Parts that carry DC current join nodes into groups. Inside a group every voltage difference
// is fixed by the DC solve. A group with no DC path to 0 V "floats": its voltages can shift
// together by one unknown. Assuming the capacitors started uncharged, no net charge can reach a
// floating group, so for each one
//
//   sum over its boundary capacitors of C (V_inside - V_outside) = 0
//
// which is one linear equation per floating group.

import { keyOf, solveCircuit, solveLinear } from './solver';
import type { CircuitElement, Point, SolveResult } from './types';

class DSU {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    this.parent.set(x, r);
    return r;
  }
  union(a: string, b: string): void {
    this.parent.set(this.find(a), this.find(b));
  }
}

const carriesDC = (e: CircuitElement) =>
  e.type === 'W' || (e.type === 'SW' && e.closed === true) || ['R', 'B', 'V', 'AM', 'L'].includes(e.type);

export function solveSteady(elements: CircuitElement[]): SolveResult {
  const r = solveCircuit(elements, { mode: 'dc' });
  const caps = elements.filter((e) => e.type === 'C' && e.value > 0);
  if (!r.ok || caps.length === 0) return r;

  const groups = new DSU();
  const grounds = elements.filter((e) => e.type === 'GND');
  for (const e of elements) {
    groups.find(keyOf(e.a));
    groups.find(keyOf(e.b));
    if (carriesDC(e)) groups.union(keyOf(e.a), keyOf(e.b));
  }
  for (const g of grounds.slice(1)) groups.union(keyOf(grounds[0].a), keyOf(g.a));
  const groupOf = (p: Point) => groups.find(keyOf(p));

  // Groups linked by capacitors form a cluster. A cluster is measured from its grounded group.
  // With no ground in it, it is measured from one of its own groups, as the solver does.
  const clusters = new DSU();
  for (const c of caps) clusters.union(groupOf(c.a), groupOf(c.b));
  const firstV = elements.find((e) => e.type === 'V');
  const zero = groupOf(grounds[0]?.a ?? firstV?.b ?? elements[0].a);
  const pinned = new Map<string, string>([[clusters.find(zero), zero]]);
  for (const c of caps) {
    const cl = clusters.find(groupOf(c.a));
    if (!pinned.has(cl)) pinned.set(cl, groupOf(firstV && clusters.find(groupOf(firstV.b)) === cl ? firstV.b : c.a));
  }
  // A current source that bridges groups has no DC path (diagnose reports it). There is no steady
  // state for the groups it drives, so leave those to the solver. The grounded group takes the
  // current, so the branches on its other side still have a steady state: a branch is the groups
  // linked by capacitors without passing through a pinned group. (If that current has to cross a
  // resistor, the solver's leakage terms let part of it through. See docs/DEVELOPMENT.md.)
  const isPinned = (g: string) => pinned.get(clusters.find(g)) === g;
  const branches = new DSU();
  for (const c of caps) {
    const [a, b] = [groupOf(c.a), groupOf(c.b)];
    if (!isPinned(a) && !isPinned(b)) branches.union(a, b);
  }
  const stuckBranches = new Set<string>();
  const stuckClusters = new Set<string>();
  for (const e of elements) {
    if (e.type !== 'I' || e.value === 0 || groupOf(e.a) === groupOf(e.b)) continue;
    for (const g of [groupOf(e.a), groupOf(e.b)]) {
      if (!isPinned(g)) stuckBranches.add(branches.find(g));
      // A pinned group with no ground behind it cannot take the current, so nothing is shielded.
      else if (clusters.find(g) !== clusters.find(zero)) stuckClusters.add(clusters.find(g));
    }
  }

  const index = new Map<string, number>();
  for (const c of caps) {
    for (const g of [groupOf(c.a), groupOf(c.b)]) {
      const stuck = stuckBranches.has(branches.find(g)) || stuckClusters.has(clusters.find(g));
      if (!stuck && !isPinned(g) && !index.has(g)) index.set(g, index.size);
    }
  }
  const n = index.size;
  if (n === 0) return r;

  // Scale by the largest capacitance, so farads to picofarads stay well conditioned.
  const cMax = Math.max(...caps.map((c) => c.value));
  const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const z = new Array<number>(n).fill(0);
  for (const c of caps) {
    const i = index.get(groupOf(c.a));
    const j = index.get(groupOf(c.b));
    if (groupOf(c.a) === groupOf(c.b)) continue;
    const k = c.value / cMax;
    const v = r.nodeV[keyOf(c.a)] - r.nodeV[keyOf(c.b)];
    if (i !== undefined) {
      A[i][i] += k;
      if (j !== undefined) A[i][j] -= k;
      z[i] -= k * v;
    }
    if (j !== undefined) {
      A[j][j] += k;
      if (i !== undefined) A[j][i] -= k;
      z[j] += k * v;
    }
  }
  const shift = solveLinear(A, z);
  if (!shift) return r;

  for (const key of Object.keys(r.nodeV)) {
    const i = index.get(groups.find(key));
    if (i !== undefined) r.nodeV[key] += shift[i];
  }
  for (const e of elements) {
    if (e.type === 'GND') continue;
    const v = r.nodeV[keyOf(e.a)] - r.nodeV[keyOf(e.b)];
    // Within one group the difference has not moved; keep the solver's value to the last digit.
    if (groupOf(e.a) === groupOf(e.b)) continue;
    const i = r.elI[e.id];
    r.elV[e.id] = v;
    r.elP[e.id] = i === null ? null : v * i;
    if (e.type === 'C') r.newState.vC[e.id] = v;
  }
  return r;
}
