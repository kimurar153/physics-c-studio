import { describe, expect, it } from 'vitest';
import { emptyState, solveCircuit } from '../src/sim/solver';
import { PRESETS } from '../src/sim/presets';
import { bulbBrightness } from '../src/sim/bulb';
import type { CircuitElement, ElementType, Point, SolveResult } from '../src/sim/types';

/** Relative tolerance check, same rule as the starter: |got - want| <= tol * max(1, |want|). */
function expectNear(got: number | null | undefined, want: number, tol = 1e-3) {
  expect(got, 'value is missing').toBeTypeOf('number');
  const err = Math.abs((got as number) - want);
  expect(err, `got ${got}, want ${want}`).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want)));
}

/** Strict relative check used for new parts: within 0.5% of the hand calculation. */
const HALF_PERCENT = 5e-3;
function expectWithinHalfPercent(got: number | null | undefined, want: number) {
  expect(got, 'value is missing').toBeTypeOf('number');
  const rel = Math.abs((got as number) - want) / Math.abs(want);
  expect(rel, `got ${got}, want ${want}`).toBeLessThanOrEqual(HALF_PERCENT);
}

const byName = (n: string) => {
  const preset = PRESETS.find((p) => p.name === n);
  if (!preset) throw new Error(`no preset ${n}`);
  return preset.build();
};

let nextId = 0;
const part = (type: ElementType, a: Point, b: Point, value = 0, extra: Partial<CircuitElement> = {}) =>
  ({ id: `t${nextId++}`, type, a, b, value, ...extra }) as CircuitElement;

/** Replace the wire between two points with another part (used to insert meters). */
function replaceWire(els: CircuitElement[], a: Point, b: Point, with_: CircuitElement) {
  const i = els.findIndex(
    (e) => e.type === 'W' && e.a[0] === a[0] && e.a[1] === a[1] && e.b[0] === b[0] && e.b[1] === b[1],
  );
  if (i < 0) throw new Error(`no wire ${a} -> ${b}`);
  els[i] = with_;
  return els;
}

function runTransient(els: CircuitElement[], dt: number, tEnd: number): SolveResult {
  let state = emptyState();
  let r!: SolveResult;
  const steps = Math.round(tEnd / dt);
  for (let i = 0; i < steps; i++) {
    r = solveCircuit(els, { mode: 'tran', dt, state });
    state = r.newState;
  }
  return r;
}

describe('starter solver checks (ported unchanged)', () => {
  it('voltage divider: 9 V across 1k + 2k gives 6 V midpoint and 3 mA', () => {
    const els = byName('Voltage divider');
    const r = solveCircuit(els);
    expectNear(r.nodeV['10,10'], 6);
    const r1 = els.find((e) => e.type === 'R')!;
    expectNear(r.elI[r1.id], 0.003);
  });

  it('series and parallel: 12 V across 1k + (2k || 2k) = 2k gives 6 mA', () => {
    const els = byName('Series and parallel');
    const r = solveCircuit(els);
    const v = els.find((e) => e.type === 'V')!;
    expectNear(-(r.elI[v.id] as number), 0.006);
  });

  it('two loop Kirchhoff: middle node is 90/13 V', () => {
    const els = byName('Two loop (Kirchhoff)');
    const r = solveCircuit(els);
    // node at (12,6): (12-V)/2 + (6-V)/4 = V/3  ->  V = 90/13
    expectNear(r.nodeV['12,6'], 90 / 13);
  });

  it('RC charging: Vc at t = tau is 5(1 - e^-1)', () => {
    const els = byName('RC charging');
    const c = els.find((e) => e.type === 'C')!;
    const r = runTransient(els, 1e-5, 0.1);
    expectNear(r.elV[c.id], 5 * (1 - Math.exp(-1)), 2e-3);
  });

  it('RL: current at t = tau (1 ms) is (5/100)(1 - e^-1)', () => {
    const els = byName('RL circuit');
    const l = els.find((e) => e.type === 'L')!;
    const r = runTransient(els, 1e-7, 1e-3);
    expectNear(r.elI[l.id], 0.05 * (1 - Math.exp(-1)), 2e-3);
  });

  it('shorted source is reported, not crashed', () => {
    const r = solveCircuit([
      { id: 'v', type: 'V', a: [0, 0], b: [0, 2], value: 5 },
      { id: 'w', type: 'W', a: [0, 0], b: [0, 2], value: 0 },
    ]);
    expect(r.ok).toBe(false);
    expect(r.warnings.join(' ')).toMatch(/No unique solution/);
  });
});

describe('ammeter', () => {
  it('in series with a 9 V, 1k + 2k divider reads 3 mA and does not disturb it', () => {
    // Hand calc: I = 9 / (1000 + 2000) = 3 mA. Ideal ammeter has 0 V across it, so midpoint stays 6 V.
    const am = part('AM', [4, 6], [10, 6]);
    const els = replaceWire(byName('Voltage divider'), [4, 6], [10, 6], am);
    const r = solveCircuit(els);
    expect(r.ok).toBe(true);
    expectWithinHalfPercent(r.elI[am.id], 0.003);
    expect(Math.abs(r.elV[am.id])).toBeLessThan(1e-9);
    expectWithinHalfPercent(r.nodeV['10,10'], 6);
  });

  it('in one branch of 2k || 2k reads half the 6 mA source current', () => {
    // Hand calc: Req = 1k + 1k = 2k, I = 12/2000 = 6 mA, equal branches split it: 3 mA each.
    const am = part('AM', [14, 6], [20, 6]);
    const els = replaceWire(byName('Series and parallel'), [14, 6], [20, 6], am);
    const r = solveCircuit(els);
    expectWithinHalfPercent(r.elI[am.id], 0.003);
  });

  it('reads the inductor current in the RL transient at t = tau', () => {
    // Hand calc: I(tau) = (5/100)(1 - e^-1) = 31.606 mA.
    const am = part('AM', [16, 14], [4, 14]);
    const els = replaceWire(byName('RL circuit'), [16, 14], [4, 14], am);
    const r = runTransient(els, 1e-7, 1e-3);
    expectWithinHalfPercent(r.elI[am.id], 0.05 * (1 - Math.exp(-1)));
  });

  it('straight across a battery is flagged as a short', () => {
    const r = solveCircuit([
      part('V', [0, 0], [0, 4], 9),
      part('AM', [0, 0], [0, 4]),
      part('GND', [0, 4], [0, 4]),
    ]);
    expect(r.ok).toBe(false);
  });
});

describe('voltmeter', () => {
  it('across R2 of the divider reads 6 V and draws no current', () => {
    // Hand calc: V(R2) = 9 * 2000 / 3000 = 6 V. Ideal voltmeter is open, so I(R1) stays 3 mA.
    const els = byName('Voltage divider');
    const vm = part('VM', [10, 10], [10, 14]);
    els.push(vm);
    const r = solveCircuit(els);
    expectWithinHalfPercent(r.elV[vm.id], 6);
    expect(r.elI[vm.id]).toBe(0);
    const r1 = els.find((e) => e.type === 'R')!;
    expectWithinHalfPercent(r.elI[r1.id], 0.003);
  });

  it('across the 2 ohm resistor in the two loop circuit reads 12 - 90/13 = 66/13 V', () => {
    const els = byName('Two loop (Kirchhoff)');
    const vm = part('VM', [6, 6], [12, 6]);
    els.push(vm);
    const r = solveCircuit(els);
    expectWithinHalfPercent(r.elV[vm.id], 66 / 13);
  });

  it('placed in series (wrong way) reads the full 9 V because no current flows', () => {
    // Hand calc: open circuit, so I = 0 and no drop across R1 or R2. The meter sees 9 - 0 = 9 V.
    const vm = part('VM', [4, 6], [10, 6]);
    const els = replaceWire(byName('Voltage divider'), [4, 6], [10, 6], vm);
    const r = solveCircuit(els);
    expect(r.ok).toBe(true);
    expectWithinHalfPercent(r.elV[vm.id], 9);
    const r1 = els.find((e) => e.type === 'R')!;
    expect(Math.abs(r.elI[r1.id] as number)).toBeLessThan(1e-9);
  });
});

describe('bulb', () => {
  const single = (R: number, extra: Partial<CircuitElement> = {}) => {
    const b = part('B', [4, 0], [4, 4], R, extra);
    return { b, els: [part('V', [0, 0], [0, 4], 10), part('W', [0, 0], [4, 0]), b, part('W', [4, 4], [0, 4]), part('GND', [0, 4], [0, 4])] };
  };

  it('one 100 ohm bulb on 10 V absorbs 1 W and glows at full brightness', () => {
    // Hand calc: I = 10/100 = 0.1 A, P = V^2/R = 100/100 = 1 W. Rated 1 W -> brightness 1.
    const { b, els } = single(100);
    const r = solveCircuit(els);
    expectWithinHalfPercent(r.elI[b.id], 0.1);
    expectWithinHalfPercent(r.elP[b.id], 1);
    expectWithinHalfPercent(bulbBrightness(r.elP[b.id]), 1);
  });

  it('two identical bulbs in series each get a quarter of the power', () => {
    // Hand calc: I = 10/200 = 0.05 A, P each = I^2 R = 0.0025 * 100 = 0.25 W -> brightness 0.25.
    const b1 = part('B', [4, 0], [4, 2], 100);
    const b2 = part('B', [4, 2], [4, 4], 100);
    const els = [part('V', [0, 0], [0, 4], 10), part('W', [0, 0], [4, 0]), b1, b2, part('W', [4, 4], [0, 4]), part('GND', [0, 4], [0, 4])];
    const r = solveCircuit(els);
    for (const b of [b1, b2]) {
      expectWithinHalfPercent(r.elP[b.id], 0.25);
      expectWithinHalfPercent(bulbBrightness(r.elP[b.id]), 0.25);
    }
  });

  it('two identical bulbs in parallel each glow as bright as one alone', () => {
    // Hand calc: each bulb sees the full 10 V, so P each = 100/100 = 1 W.
    const b1 = part('B', [4, 0], [4, 4], 100);
    const b2 = part('B', [6, 0], [6, 4], 100);
    const els = [
      part('V', [0, 0], [0, 4], 10),
      part('W', [0, 0], [4, 0]),
      part('W', [4, 0], [6, 0]),
      b1,
      b2,
      part('W', [6, 4], [4, 4]),
      part('W', [4, 4], [0, 4]),
      part('GND', [0, 4], [0, 4]),
    ];
    const r = solveCircuit(els);
    for (const b of [b1, b2]) expectWithinHalfPercent(r.elP[b.id], 1);
  });

  it('brightness scales with the bulb rating and clamps at full', () => {
    // Hand calc: 1 W into a 4 W bulb -> 0.25. 1 W into a 0.5 W bulb -> clamped to 1.
    const { b, els } = single(100, { rated: 4 });
    const r = solveCircuit(els);
    expectWithinHalfPercent(bulbBrightness(r.elP[b.id], b.rated), 0.25);
    expect(bulbBrightness(r.elP[b.id], 0.5)).toBe(1);
    expect(bulbBrightness(null)).toBe(0);
  });
});

describe('power output', () => {
  it('battery supplies what the divider resistors absorb', () => {
    // Hand calc: P = 9 V * 3 mA = 27 mW. Battery p is negative (it supplies), resistors 9 + 18 mW.
    const els = byName('Voltage divider');
    const r = solveCircuit(els);
    const [r1, r2] = els.filter((e) => e.type === 'R');
    const v = els.find((e) => e.type === 'V')!;
    expectWithinHalfPercent(r.elP[r1.id], 0.009);
    expectWithinHalfPercent(r.elP[r2.id], 0.018);
    expectWithinHalfPercent(r.elP[v.id], -0.027);
  });
});
