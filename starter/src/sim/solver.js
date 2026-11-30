// Modified Nodal Analysis (MNA) circuit solver.
// Supports DC steady state and transient analysis (backward Euler).
//
// Element shape:
//   { id, type, a: [x, y], b: [x, y], value, closed }
// Types:
//   W   ideal wire           R  resistor (ohms)
//   C   capacitor (farads)   L  inductor (henries)
//   V   voltage source (a is the + terminal)
//   I   current source (current flows a -> b through the source)
//   SW  switch (closed: ideal wire, open: nothing)
//   GND ground reference (uses only `a`)
//
// Sign convention for element results:
//   v = Va - Vb
//   i = current flowing from terminal a to terminal b THROUGH the element
//   p = v * i  (positive means the element absorbs power)

const GMIN = 1e-12;

export const keyOf = (p) => `${p[0]},${p[1]}`;

class UnionFind {
  constructor() {
    this.parent = new Map();
  }
  find(x) {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let root = x;
    while (this.parent.get(root) !== root) root = this.parent.get(root);
    let cur = x;
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur);
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  keys() {
    return [...this.parent.keys()];
  }
}

export function solveLinear(A, z) {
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
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = z[r];
    for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
    x[r] = s / A[r][r];
  }
  if (x.some((v) => !Number.isFinite(v))) return null;
  return x;
}

export function emptyState() {
  return { vC: {}, iL: {} };
}

/**
 * Solve the circuit.
 * @param {Array} elements
 * @param {{mode?: 'dc'|'tran', dt?: number, state?: {vC:Object,iL:Object}}} opts
 */
export function solveCircuit(elements, { mode = 'dc', dt = 1e-3, state = emptyState() } = {}) {
  const warnings = [];
  const result = {
    ok: true,
    warnings,
    nodeV: {},
    elV: {},
    elI: {},
    newState: emptyState(),
  };

  const uf = new UnionFind();
  const active = [];
  const grounds = [];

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

  let groundKey;
  if (grounds.length) {
    groundKey = keyOf(grounds[0].a);
  } else {
    const firstV = active.find((e) => e.type === 'V');
    groundKey = firstV ? keyOf(firstV.b) : uf.keys()[0];
    warnings.push('No ground placed, so the negative side of the first source is treated as 0 V.');
  }
  const groundRoot = uf.find(groundKey);

  const idx = new Map();
  for (const k of uf.keys()) {
    const r = uf.find(k);
    if (r !== groundRoot && !idx.has(r)) idx.set(r, idx.size);
  }
  const nodeIndex = (p) => {
    const r = uf.find(keyOf(p));
    return r === groundRoot ? -1 : idx.get(r);
  };

  const n = idx.size;
  const branch = new Map();
  for (const e of active) {
    if (e.type === 'V' || e.type === 'L') branch.set(e.id, n + branch.size);
  }
  const N = n + branch.size;
  if (N === 0) {
    for (const k of uf.keys()) result.nodeV[k] = 0;
    return result;
  }

  const A = Array.from({ length: N }, () => new Array(N).fill(0));
  const z = new Array(N).fill(0);
  const add = (r, c, v) => {
    if (r >= 0 && c >= 0) A[r][c] += v;
  };
  const addZ = (r, v) => {
    if (r >= 0) z[r] += v;
  };
  const stampG = (p, q, g) => {
    add(p, p, g);
    add(q, q, g);
    add(p, q, -g);
    add(q, p, -g);
  };

  for (let i = 0; i < n; i++) A[i][i] += GMIN;

  const tran = mode === 'tran';

  for (const e of active) {
    const p = nodeIndex(e.a);
    const q = nodeIndex(e.b);
    switch (e.type) {
      case 'R': {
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
        const k = branch.get(e.id);
        add(p, k, 1);
        add(q, k, -1);
        add(k, p, 1);
        add(k, q, -1);
        if (tran) {
          const r = Math.max(e.value, 1e-15) / dt;
          add(k, k, -r);
          z[k] = -r * (state.iL[e.id] ?? 0);
        }
        break;
      }
      case 'V': {
        const k = branch.get(e.id);
        add(p, k, 1);
        add(q, k, -1);
        add(k, p, 1);
        add(k, q, -1);
        z[k] = e.value;
        break;
      }
      case 'I': {
        addZ(p, -e.value);
        addZ(q, e.value);
        break;
      }
      default:
        break;
    }
  }

  const x = solveLinear(A, z);
  if (!x) {
    result.ok = false;
    warnings.push(
      'No unique solution. Check for a shorted voltage source, two sources fighting in parallel, or an inductor loop.'
    );
    return result;
  }

  const volt = (p) => {
    const i = nodeIndex(p);
    return i < 0 ? 0 : x[i];
  };

  for (const k of uf.keys()) {
    const r = uf.find(k);
    result.nodeV[k] = r === groundRoot ? 0 : x[idx.get(r)];
  }

  for (const e of elements) {
    if (e.type === 'GND') continue;
    const v = volt(e.a) - volt(e.b);
    let i = null;
    switch (e.type) {
      case 'R':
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
        i = x[branch.get(e.id)];
        result.newState.iL[e.id] = i;
        break;
      case 'V':
        i = x[branch.get(e.id)];
        break;
      case 'I':
        i = e.value;
        break;
      default:
        i = null;
    }
    result.elV[e.id] = v;
    result.elI[e.id] = i;
  }

  return result;
}
