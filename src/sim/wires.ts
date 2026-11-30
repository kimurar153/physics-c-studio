// Currents through ideal wires and closed switches. No React here.
//
// The solver merges the two ends of a wire into one node, so it never solves for wire current.
// We recover it with Kirchhoff's junction rule: every other part pushes its current into or out
// of grid points, and the wires inside each node must carry that current between those points.
// On a spanning tree of the wires the split is unique. If wires form a closed loop, the split
// around that loop is not determined by ideal wires, so the extra (non tree) wires get 0.
//
// Separate ground symbols are joined by hidden links. Drawn wires always go into the tree first,
// and a hidden ground link is used only to join pieces no drawn wire connects. So when a drawn
// wire runs between two grounds, the current shows on the wire the student drew.

import { keyOf } from './solver';
import type { CircuitElement, SolveResult } from './types';

const isConductor = (e: CircuitElement) => e.type === 'W' || (e.type === 'SW' && e.closed === true);

interface Edge {
  /** Element id, or null for the hidden link between separate ground symbols. */
  id: string | null;
  a: string;
  b: string;
}

/** Current from a to b through each wire and switch, keyed by element id. Open switches get 0. */
export function wireCurrents(elements: CircuitElement[], r: SolveResult): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of elements) if (e.type === 'W' || e.type === 'SW') out[e.id] = 0;
  if (!r.ok) return out;

  // Current that parts deliver into each grid point. A part carrying i from a to b
  // takes i out of point a and delivers it into point b.
  const supply = new Map<string, number>();
  const addSupply = (k: string, v: number) => supply.set(k, (supply.get(k) ?? 0) + v);
  for (const e of elements) {
    if (e.type === 'GND' || isConductor(e)) continue;
    const i = r.elI[e.id];
    if (i === null || i === undefined || !Number.isFinite(i)) continue;
    addSupply(keyOf(e.a), -i);
    addSupply(keyOf(e.b), i);
  }

  const edges: Edge[] = elements.filter(isConductor).map((e) => ({ id: e.id, a: keyOf(e.a), b: keyOf(e.b) }));
  // Separate ground symbols are the same node, so current can flow between them.
  const grounds = elements.filter((e) => e.type === 'GND');
  for (let i = 1; i < grounds.length; i++) edges.push({ id: null, a: keyOf(grounds[0].a), b: keyOf(grounds[i].a) });

  // Spanning forest: drawn wires first, then hidden ground links (Kruskal style, by priority).
  const root = new Map<string, string>();
  const find = (k: string): string => {
    let r = k;
    while (root.has(r) && root.get(r) !== r) r = root.get(r)!;
    root.set(k, r);
    return r;
  };
  const adj = new Map<string, { edge: Edge; other: string }[]>();
  const link = (k: string, edge: Edge, other: string) => {
    if (!adj.has(k)) adj.set(k, []);
    adj.get(k)!.push({ edge, other });
  };
  for (const edge of edges) {
    if (edge.a === edge.b) continue;
    const ra = find(edge.a);
    const rb = find(edge.b);
    if (ra === rb) continue; // would close a loop: not a tree edge, carries 0
    root.set(ra, rb);
    link(edge.a, edge, edge.b);
    link(edge.b, edge, edge.a);
  }

  // Walk each tree breadth first, then push current from the leaves toward its root.
  const visited = new Set<string>();
  for (const start of adj.keys()) {
    if (visited.has(start)) continue;
    const order: string[] = [];
    const parentEdge = new Map<string, { edge: Edge; parent: string }>();
    visited.add(start);
    const queue = [start];
    while (queue.length) {
      const k = queue.shift()!;
      order.push(k);
      for (const { edge, other } of adj.get(k) ?? []) {
        if (visited.has(other)) continue;
        visited.add(other);
        parentEdge.set(other, { edge, parent: k });
        queue.push(other);
      }
    }
    const flow = new Map<string, number>();
    for (let n = order.length - 1; n > 0; n--) {
      const k = order[n];
      // Current that must leave point k toward its parent.
      const f = (supply.get(k) ?? 0) + (flow.get(k) ?? 0);
      const { edge, parent } = parentEdge.get(k)!;
      flow.set(parent, (flow.get(parent) ?? 0) + f);
      if (edge.id !== null) out[edge.id] = edge.a === k ? f : -f;
    }
  }
  return out;
}
