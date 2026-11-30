import { describe, expect, it } from 'vitest';
import { parseFile, toJSON } from '../src/board/circuitFile';
import { PRESETS } from '../src/sim/presets';
import { Simulation } from '../src/sim/simulation';
import { solveCircuit } from '../src/sim/solver';
import { solveSteady } from '../src/sim/steady';
import { autoDt, autoSubsteps } from '../src/sim/timestep';
import type { CircuitElement, ElementType, Point } from '../src/sim/types';
import { useCircuitStore } from '../src/store/circuitStore';

const part = (id: string, type: ElementType, a: Point, b: Point, value = 0, extra: Partial<CircuitElement> = {}) =>
  ({ id, type, a, b, value, ...extra }) as CircuitElement;
const gnd = (id: string, p: Point) => part(id, 'GND', p, p);

function near(got: number, want: number, what = '') {
  expect(Math.abs(got - want) / Math.abs(want), `${what} got ${got}, want ${want}`).toBeLessThanOrEqual(5e-3);
}

/** 12 V, 1k, then capacitors in series down to ground. */
const series = (...cs: number[]): CircuitElement[] => [
  part('v', 'V', [0, 0], [0, 12], 12),
  part('r', 'R', [0, 0], [4, 0], 1000),
  ...cs.map((c, k) => part(`c${k + 1}`, 'C', [4, 2 * k], [4, 2 * k + 2], c)),
  part('w', 'W', [4, 2 * cs.length], [0, 12]),
  gnd('g', [0, 12]),
];

describe('capacitors in series in DC steady state', () => {
  it('split the voltage by 1/C, not by the leakage term', () => {
    // Hand calc: same charge on both, so V1 = 12 C2/(C1 + C2) and V2 = 12 C1/(C1 + C2).
    // The plain DC solve reads 8 V and 4 V for every one of these.
    for (const [c1, c2, v1, v2] of [
      [1e-6, 1e-6, 6, 6],
      [1e-6, 4e-6, 9.6, 2.4],
      [3e-6, 1e-6, 3, 9],
      [1e-12, 1e-3, 12, 12e-9],
    ]) {
      const els = series(c1, c2);
      expect(solveCircuit(els).elV.c1).toBeCloseTo(8, 4); // the bug being fixed
      const r = solveSteady(els);
      near(r.elV.c1, v1, `${c1}, ${c2} V1`);
      near(r.elV.c2, v2, `${c1}, ${c2} V2`);
      near(r.newState.vC.c1, v1);
      expect(r.elV.r).toBe(solveCircuit(els).elV.r);
    }
  });

  it('three in series carry the same charge', () => {
    // Hand calc: 1/Ceq = 1/1 + 1/2 + 1/3 = 11/6 per uF, Q = 12 (6/11) = 6.5455 uC.
    const r = solveSteady(series(1e-6, 2e-6, 3e-6));
    near(r.elV.c1, 72 / 11);
    near(r.elV.c2, 36 / 11);
    near(r.elV.c3, 24 / 11);
  });

  it('agrees with running Time mode until it settles', () => {
    const els = series(2e-6, 5e-6);
    const dt = autoDt(els);
    const sim = new Simulation(dt);
    sim.setDt(dt, autoSubsteps(els, dt));
    sim.step(els, Math.round(0.03 / dt)); // tau = 1k * 10/7 uF = 1.43 ms
    const now = sim.instant(els);
    const r = solveSteady(els);
    near(r.elV.c1, now.elV.c1);
    near(r.elV.c2, now.elV.c2);
  });

  it('a bridge of capacitors balances, and a voltmeter reads the corrected node', () => {
    // Hand calc: left 1 and 3 uF, right 2 and 6 uF: both midpoints at 12 * 1/4 = 3 V, so the 5 uF
    // bridge capacitor and the voltmeter across it read 0 V.
    const els = [
      part('v', 'V', [0, 0], [0, 4], 12),
      part('w1', 'W', [0, 0], [4, 0]),
      part('w2', 'W', [4, 0], [8, 0]),
      part('a', 'C', [4, 0], [4, 2], 1e-6),
      part('b', 'C', [4, 2], [4, 4], 3e-6),
      part('c', 'C', [8, 0], [8, 2], 2e-6),
      part('d', 'C', [8, 2], [8, 4], 6e-6),
      part('x', 'C', [4, 2], [8, 2], 5e-6),
      part('m', 'VM', [4, 2], [0, 4]),
      part('w3', 'W', [8, 4], [4, 4]),
      part('w4', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const r = solveSteady(els);
    near(r.elV.b, 3);
    near(r.elV.d, 3);
    near(r.elV.m, 3);
    expect(Math.abs(r.elV.x)).toBeLessThan(1e-9);
  });

  it('keeps a battery inside a floating group at its own voltage', () => {
    // 12 V - C1 (1 uF) - 5 V battery - C2 (1 uF) - ground. Around the loop the capacitors share
    // 12 - 5 = 7 V, and equal capacitors take 3.5 V each.
    const els = [
      part('v', 'V', [0, 0], [0, 8], 12),
      part('c1', 'C', [0, 0], [4, 0], 1e-6),
      part('v2', 'V', [4, 0], [4, 4], 5),
      part('c2', 'C', [4, 4], [4, 8], 1e-6),
      part('w', 'W', [4, 8], [0, 8]),
      gnd('g', [0, 8]),
    ];
    const r = solveSteady(els);
    near(r.elV.c1, 3.5);
    near(r.elV.c2, 3.5);
    near(r.elV.v2, 5);
  });

  it('leaves everything else exactly as the solver had it', () => {
    for (const p of PRESETS.filter((x) => !x.name.includes('series'))) {
      const els = p.build();
      expect(solveSteady(els), p.name).toEqual(solveCircuit(els));
    }
    // Parallel capacitors, no ground, a shorted battery, and an empty board.
    const par = [...series(1e-6), part('c2', 'C', [4, 0], [4, 2], 3e-6)];
    near(solveSteady(par).elV.c1, 12);
    const bare = series(1e-6, 4e-6).filter((e) => e.type !== 'GND');
    near(solveSteady(bare).elV.c1, 9.6);
    expect(solveSteady([part('v', 'V', [0, 0], [0, 2], 5), part('w', 'W', [0, 0], [0, 2])]).ok).toBe(false);
    expect(solveSteady([]).ok).toBe(true);
  });

  it('a stuck current source elsewhere on the grounded circuit does not bring the bug back', () => {
    // Found in review: each of these read 8 V and 4 V again, unflagged.
    const extras: CircuitElement[][] = [
      [part('i', 'I', [0, 0], [8, 0], 1e-3)], // to a dangling end
      [part('i', 'I', [0, 12], [8, 8], 1e-3), part('c3', 'C', [8, 8], [0, 12], 1e-6)], // into its own capacitor
      [part('i', 'I', [0, 12], [8, 8], 1e-3), part('s', 'SW', [8, 8], [0, 0], 0, { closed: false })],
    ];
    for (const extra of extras) {
      const r = solveSteady([...series(1e-6, 4e-6), ...extra]);
      near(r.elV.c1, 9.6);
      near(r.elV.c2, 2.4);
    }
    // A source straight into the node between them has no steady state, so it is left alone.
    const into = [...series(1e-6, 4e-6), part('i', 'I', [0, 12], [4, 2], 1e-3)];
    expect(solveSteady(into).elV).toEqual(solveCircuit(into).elV);
  });

  it('a second, ungrounded circuit on the board splits correctly too', () => {
    // Hand calc: 10 V across 2 and 3 uF: 6 V and 4 V.
    const els = [
      ...series(1e-6, 4e-6),
      part('v9', 'V', [20, 0], [20, 4], 10),
      part('d1', 'C', [20, 0], [20, 2], 2e-6),
      part('d2', 'C', [20, 2], [20, 4], 3e-6),
    ];
    const r = solveSteady(els);
    near(r.elV.d1, 6);
    near(r.elV.d2, 4);
    near(r.elV.c1, 9.6);
  });

  it('a stuck current source into a capacitor is left to diagnose', () => {
    const els = [part('i', 'I', [0, 4], [0, 0], 1e-3), part('c', 'C', [0, 0], [0, 4], 1e-6), gnd('g', [0, 4])];
    expect(solveSteady(els)).toEqual(solveCircuit(els));
  });
});

describe('new presets', () => {
  const build = (name: string) => PRESETS.find((p) => p.name === name)!.build();
  const volts = (name: string) => {
    const els = build(name);
    const r = solveSteady(els);
    return els.filter((e) => e.type === 'C').map((e) => r.elV[e.id]);
  };

  it('capacitors in series: 1 uF and 3 uF on 12 V read 9 V and 3 V', () => {
    // Hand calc: Ceq = 0.75 uF, Q = 9 uC, V1 = 9 V, V2 = 3 V.
    const [v1, v2] = volts('Capacitors in series');
    near(v1, 9);
    near(v2, 3);
  });

  it('capacitors in parallel: both read 12 V', () => {
    for (const v of volts('Capacitors in parallel')) near(v, 12);
  });

  it('capacitor presets charge with the right time constant in Time mode', () => {
    // Hand calc: series tau = 1k * 0.75 uF = 0.75 ms, parallel tau = 1k * 4 uF = 4 ms.
    for (const [name, tau] of [['Capacitors in series', 0.75e-3], ['Capacitors in parallel', 4e-3]] as const) {
      const p = PRESETS.find((x) => x.name === name)!;
      const els = p.build();
      const sim = new Simulation(p.dt);
      sim.step(els, Math.round(tau / p.dt));
      const r = sim.instant(els);
      const res = els.find((e) => e.type === 'R')!;
      near(r.elV[res.id], 12 * Math.exp(-sim.t / tau), name);
    }
  });

  it('LC oscillation follows 5(1 - cos 1000 t) within 0.5% of its 10 V swing for 10 periods', () => {
    // Hand calc: w = 1/sqrt(10 mH * 100 uF) = 1000 rad/s. Run through the store, as the board does.
    const s = () => useCircuitStore.getState();
    s().loadPreset('LC oscillation');
    expect(s().sim.substeps).toBeGreaterThan(4);
    s().advance(Math.round((20 * Math.PI) / 1000 / s().dt));
    const { t, ys } = s().sim.samples;
    const worst = Math.max(...t.map((ti, k) => Math.abs((ys[0][k] as number) - 5 * (1 - Math.cos(1000 * ti)))));
    expect(worst / 10).toBeLessThanOrEqual(5e-3);
    // The theory curve on the scope is the same function.
    expect(s().theory!.f(0.001)).toBeCloseTo(5 * (1 - Math.cos(1)), 9);
    // A saved, unedited copy comes back with its substeps.
    const parsed = parseFile(toJSON({ elements: s().elements, mode: s().mode, presetName: s().presetName, intact: s().intact }));
    if (!parsed.ok) throw new Error(parsed.error);
    s().loadPreset('Voltage divider');
    s().loadCircuit(parsed.file);
    expect([s().intact, s().sim.substeps]).toEqual([true, 63]);
  });
});
