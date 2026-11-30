// Modified Nodal Analysis (MNA) circuit solver.
// Supports DC steady state and transient analysis (backward Euler).
//
// Ported from starter/src/sim/solver.js. The math for W, R, C, L, V, I, SW and GND is unchanged.
// Added parts:
//   AM  ammeter:   stamped as a 0 V source, so it has zero resistance and its branch
//                  unknown is the current through it (a -> b).
//   VM  voltmeter: open circuit. Stamps nothing and reports Va - Vb with zero current.
//   B   bulb:      a resistor. Brightness follows power (see bulb.ts).
//
// Sign convention for element results:
//   v = Va - Vb
//   i = current flowing from terminal a to terminal b THROUGH the element
//   p = v * i  (positive means the element absorbs power)

import type {
  CircuitElement,
  Point,
  SolveOptions,
  SolveResult,
  TransientState,
} from './types';

const GMIN = 1e-12;

export const keyOf = (p: Point): string => `${p[0]},${p[1]}`;

class UnionFind {
  parent = new Map<string, string>();

  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) root = this.parent.get(root)!;
    let cur = x;
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }

  keys(): string[] {
    return [...this.parent.keys()];
  }
}

/** Gaussian elimination with partial pivoting. Mutates A and z. Returns null if singular. */
export function solveLinear(A: number[][], z: number[]): number[] | null {
  const n = z.length;
  for (let c = 0; c < n; c++) {
    let piv = c;
    let max = Math.abs(A[c][c]);
    for (let r = c + 1; r < n; r++) {
      const v = Math.abs(A[r][c]);
      if (v > max) {
        max = v;
        piv = r;
      }
    }
    if (max < 1e-18) return null;
    if (piv !== c) {
      [A[c], A[piv]] = [A[piv], A[c]];
      [z[c], z[piv]] = [z[piv], z[c]];
    }
    const d = A[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / d;
      if (f === 0) continue;
      const rowR = A[r];
      const rowC = A[c];
      for (let k = c; k < n; k++) rowR[k] -= f * rowC[k];
      z[r] -= f * z[c];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = z[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  if (x.some((v) => !Number.isFinite(v))) return null;
  return x;
}

export function emptyState(): TransientState {
  return { vC: {}, iL: {} };
}

/** Parts that get an extra MNA branch-current unknown. */
const hasBranch = (type: CircuitElement['type']) => type === 'V' || type === 'L' || type === 'AM';

export function solveCircuit(
  elements: CircuitElement[],
  { mode = 'dc', dt = 1e-3, state = emptyState() }: SolveOptions = {},
): SolveResult {
  const warnings: string[] = [];
  const result: SolveResult = {
    ok: true,
    warnings,
    nodeV: {},
    elV: {},
    elI: {},
    elP: {},
    newState: emptyState(),
  };

  const uf = new UnionFind();
  const active: CircuitElement[] = [];
  const grounds: CircuitElement[] = [];

  for (const e of elements) {
    if (e.type === 'GND') {
      uf.find(keyOf(e.a));
      grounds.push(e);
      continue;
    }
    uf.find(keyOf(e.a));
    uf.find(keyOf(e.b));
    if (e.type === 'W' || (e.type === 'SW' && e.closed)) {
      uf.union(keyOf(e.a), keyOf(e.b));
    } else if (e.type !== 'SW') {
      active.push(e);
    }
  }

  if (uf.keys().length === 0) return result;

  for (let i = 1; i < grounds.length; i++) uf.union(keyOf(grounds[0].a), keyOf(grounds[i].a));

  let groundKey: string;
  if (grounds.length) {
    groundKey = keyOf(grounds[0].a);
  } else {
    const firstV = active.find((e) => e.type === 'V');
    groundKey = firstV ? keyOf(firstV.b) : uf.keys()[0];
    warnings.push('No ground placed, so the negative side of the first source is treated as 0 V.');
  }
  const groundRoot = uf.find(groundKey);

  const idx = new Map<string, number>();
  for (const k of uf.keys()) {
    const r = uf.find(k);
    if (r !== groundRoot && !idx.has(r)) idx.set(r, idx.size);
  }
  const nodeIndex = (p: Point): number => {
    const r = uf.find(keyOf(p));
    return r === groundRoot ? -1 : idx.get(r)!;
  };

  const n = idx.size;
  const branch = new Map<string, number>();
  for (const e of active) {
    if (hasBranch(e.type)) branch.set(e.id, n + branch.size);
  }
  const N = n + branch.size;
  if (N === 0) {
    for (const k of uf.keys()) result.nodeV[k] = 0;
    return result;
  }

  const A: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const z = new Array<number>(N).fill(0);
  const add = (r: number, c: number, v: number) => {
    if (r >= 0 && c >= 0) A[r][c] += v;
  };
  const addZ = (r: number, v: number) => {
    if (r >= 0) z[r] += v;
  };
  const stampG = (p: number, q: number, g: number) => {
    add(p, p, g);
    add(q, q, g);
    add(p, q, -g);
    add(q, p, -g);
  };
  // Branch stamp shared by voltage sources, inductors, and ammeters:
  // the branch current leaves node p and enters node q, and row k fixes Vp - Vq.
  const stampBranch = (p: number, q: number, k: number) => {
    add(p, k, 1);
    add(q, k, -1);
    add(k, p, 1);
    add(k, q, -1);
  };

  for (let i = 0; i < n; i++) A[i][i] += GMIN;

  const tran = mode === 'tran';

  for (const e of active) {
    const p = nodeIndex(e.a);
    const q = nodeIndex(e.b);
    switch (e.type) {
      case 'R':
      case 'B': {
        const R = Math.max(Math.abs(e.value), 1e-9);
        stampG(p, q, 1 / R);
        break;
      }
      case 'C': {
        if (tran) {
          const g = Math.max(e.value, 1e-18) / dt;
          const vPrev = state.vC[e.id] ?? 0;
          stampG(p, q, g);
          addZ(p, g * vPrev);
          addZ(q, -g * vPrev);
        } else {
          stampG(p, q, GMIN);
        }
        break;
      }
      case 'L': {
        const k = branch.get(e.id)!;
        stampBranch(p, q, k);
        if (tran) {
          const r = Math.max(e.value, 1e-15) / dt;
          add(k, k, -r);
          z[k] = -r * (state.iL[e.id] ?? 0);
        }
        break;
      }
      case 'V': {
        const k = branch.get(e.id)!;
        stampBranch(p, q, k);
        z[k] = e.value;
        break;
      }
      case 'AM': {
        // A 0 V source: Va - Vb = 0, current is the branch unknown.
        const k = branch.get(e.id)!;
        stampBranch(p, q, k);
        z[k] = 0;
        break;
      }
      case 'I': {
        addZ(p, -e.value);
        addZ(q, e.value);
        break;
      }
      default:
        // VM is an ideal open circuit: no stamp.
        break;
    }
  }

  const x = solveLinear(A, z);
  if (!x) {
    result.ok = false;
    warnings.push(
      'No unique solution. Check for a shorted voltage source, two sources fighting in parallel, an inductor loop, or an ammeter connected straight across a source.',
    );
    return result;
  }

  const volt = (p: Point) => {
    const i = nodeIndex(p);
    return i < 0 ? 0 : x[i];
  };

  for (const k of uf.keys()) {
    const r = uf.find(k);
    result.nodeV[k] = r === groundRoot ? 0 : x[idx.get(r)!];
  }

  for (const e of elements) {
    if (e.type === 'GND') continue;
    const v = volt(e.a) - volt(e.b);
    let i: number | null;
    switch (e.type) {
      case 'R':
      case 'B':
        i = v / Math.max(Math.abs(e.value), 1e-9);
        break;
      case 'C':
        if (tran) {
          const g = Math.max(e.value, 1e-18) / dt;
          i = g * (v - (state.vC[e.id] ?? 0));
        } else {
          i = 0;
        }
        result.newState.vC[e.id] = v;
        break;
      case 'L':
        i = x[branch.get(e.id)!];
        result.newState.iL[e.id] = i;
        break;
      case 'V':
      case 'AM':
        i = x[branch.get(e.id)!];
        break;
      case 'I':
        i = e.value;
        break;
      case 'VM':
        i = 0;
        break;
      default:
        i = null;
    }
    result.elV[e.id] = v;
    result.elI[e.id] = i;
    result.elP[e.id] = i === null ? null : v * i;
  }

  return result;
}
