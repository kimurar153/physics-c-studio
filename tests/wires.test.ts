import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/sim/presets';
import { solveCircuit } from '../src/sim/solver';
import { wireCurrents } from '../src/sim/wires';
import { rcCharge, rlcStepCurrent, rlcStepVc } from '../src/sim/analytic';
import type { CircuitElement, Point } from '../src/sim/types';

const build = (name: string) => PRESETS.find((p) => p.name === name)!.build();
const wireAt = (els: CircuitElement[], a: Point, b: Point) =>
  els.find((e) => e.type === 'W' && e.a.join() === a.join() && e.b.join() === b.join())!.id;

function expectWithinHalfPercent(got: number, want: number) {
  expect(Math.abs(got - want) / Math.abs(want), `got ${got}, want ${want}`).toBeLessThanOrEqual(5e-3);
}

describe('wire currents from the junction rule', () => {
  it('voltage divider: both wires carry the 3 mA loop current', () => {
    // Hand calc: 9 V / 3k = 3 mA, out of the + terminal along the top, back along the bottom.
    const els = build('Voltage divider');
    const w = wireCurrents(els, solveCircuit(els));
    expectWithinHalfPercent(w[wireAt(els, [4, 6], [10, 6])], 0.003);
    expectWithinHalfPercent(w[wireAt(els, [10, 14], [4, 14])], 0.003);
  });

  it('series and parallel: branch wires carry 3 mA and the return carries 6 mA', () => {
    // Hand calc: 6 mA total splits equally through two 2k resistors.
    const els = build('Series and parallel');
    const w = wireCurrents(els, solveCircuit(els));
    expectWithinHalfPercent(w[wireAt(els, [14, 6], [20, 6])], 0.003);
    expectWithinHalfPercent(w[wireAt(els, [20, 14], [14, 14])], 0.003);
    expectWithinHalfPercent(w[wireAt(els, [14, 14], [4, 14])], 0.006);
  });

  it('two loop: bottom wires carry 33/13 A and 3/13 A back toward the left', () => {
    // Hand calc: 30/13 A comes down the 3 ohm resistor, 3/13 A comes back through the 6 V battery
    // (it is being charged), and 33/13 A returns to the 12 V battery. Wires point left to right,
    // so their a -> b currents are negative.
    const els = build('Two loop (Kirchhoff)');
    const w = wireCurrents(els, solveCircuit(els));
    expectWithinHalfPercent(w[wireAt(els, [12, 14], [20, 14])], -3 / 13);
    expectWithinHalfPercent(w[wireAt(els, [4, 14], [12, 14])], -33 / 13);
    expectWithinHalfPercent(w[wireAt(els, [4, 6], [6, 6])], 33 / 13);
  });

  it('a closed switch carries current and an open one carries none', () => {
    // Hand calc: DC RL circuit, inductor is a short, I = 5 / 100 = 50 mA.
    const els = build('RL circuit');
    const sw = els[1];
    expectWithinHalfPercent(wireCurrents(els, solveCircuit(els))[sw.id], 0.05);
    const open = els.map((e) => (e.id === sw.id ? { ...e, closed: false } : e));
    expect(wireCurrents(open, solveCircuit(open))[sw.id]).toBe(0);
  });

  it('current returns through separate ground symbols', () => {
    // Hand calc: 10 V across 1k = 10 mA, returning to ground through the right hand wire.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 4], value: 10 },
      { id: 'g1', type: 'GND', a: [0, 4], b: [0, 4], value: 0 },
      { id: 'w1', type: 'W', a: [0, 0], b: [4, 0], value: 0 },
      { id: 'r', type: 'R', a: [4, 0], b: [4, 4], value: 1000 },
      { id: 'w2', type: 'W', a: [4, 4], b: [6, 4], value: 0 },
      { id: 'g2', type: 'GND', a: [6, 4], b: [6, 4], value: 0 },
    ];
    const w = wireCurrents(els, solveCircuit(els));
    expectWithinHalfPercent(w.w1, 0.01);
    expectWithinHalfPercent(w.w2, 0.01);
  });

  it('drawn wires between two ground symbols carry the current, not the hidden ground link', () => {
    // Failing case found in review. Hand calc: 10 V across 1k + 1k = 5 mA around the loop. Both bottom
    // wires are drawn from right to left, the way the current returns to the battery.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [4, 6], b: [4, 14], value: 10 },
      { id: 'r1', type: 'R', a: [4, 6], b: [10, 6], value: 1000 },
      { id: 'r2', type: 'R', a: [10, 6], b: [10, 14], value: 1000 },
      { id: 'w1', type: 'W', a: [10, 14], b: [7, 14], value: 0 },
      { id: 'w2', type: 'W', a: [7, 14], b: [4, 14], value: 0 },
      { id: 'g1', type: 'GND', a: [4, 14], b: [4, 14], value: 0 },
      { id: 'g2', type: 'GND', a: [10, 14], b: [10, 14], value: 0 },
    ];
    const w = wireCurrents(els, solveCircuit(els));
    expectWithinHalfPercent(w.w1, 0.005);
    expectWithinHalfPercent(w.w2, 0.005);
  });

  it('returns zeros when the circuit has no solution', () => {
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 2], value: 5 },
      { id: 'w', type: 'W', a: [0, 0], b: [0, 2], value: 0 },
    ];
    expect(wireCurrents(els, solveCircuit(els))).toEqual({ w: 0 });
  });
});

describe('analytic curves', () => {
  it('RC charge at tau is 63.2% of V', () => {
    expectWithinHalfPercent(rcCharge(0.1, 5, 1000, 100e-6), 3.1606);
  });

  it('RLC step response starts at rest and settles at V in every damping case', () => {
    for (const R of [10, 20, 50]) {
      expect(rlcStepVc(0, 5, R, 0.01, 100e-6)).toBeCloseTo(0, 12);
      expect(rlcStepCurrent(0, 5, R, 0.01, 100e-6)).toBeCloseTo(0, 12);
      expect(rlcStepVc(1, 5, R, 0.01, 100e-6)).toBeCloseTo(5, 9);
    }
  });

  it('current is C dVc/dt in every damping case', () => {
    for (const R of [10, 20, 50]) {
      const t = 2e-3;
      const h = 1e-8;
      const dVdt = (rlcStepVc(t + h, 5, R, 0.01, 100e-6) - rlcStepVc(t - h, 5, R, 0.01, 100e-6)) / (2 * h);
      expectWithinHalfPercent(rlcStepCurrent(t, 5, R, 0.01, 100e-6), 100e-6 * dVdt);
    }
  });
});
