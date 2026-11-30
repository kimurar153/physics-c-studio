import { beforeEach, describe, expect, it } from 'vitest';
import { PRESETS } from '../src/sim/presets';
import { Simulation } from '../src/sim/simulation';
import { autoDt, autoSubsteps, fastestTimeScale, niceFloor, theveninResistance } from '../src/sim/timestep';
import { rlcStepCurrent, rlcStepVc } from '../src/sim/analytic';
import type { CircuitElement } from '../src/sim/types';
import { useCircuitStore } from '../src/store/circuitStore';

const build = (name: string) => PRESETS.find((p) => p.name === name)!.build();

function expectWithinHalfPercent(got: number | null | undefined, want: number, what = '') {
  expect(got, `${what} missing`).toBeTypeOf('number');
  expect(Math.abs((got as number) - want) / Math.abs(want), `${what} got ${got}, want ${want}`).toBeLessThanOrEqual(
    5e-3,
  );
}

/** Run with the automatic step and substeps, the way the board runs an edited circuit. */
function runAuto(els: CircuitElement[], probeId: string, q: 'V' | 'I', tEnd: number) {
  const dt = autoDt(els);
  const sim = new Simulation(dt);
  sim.setDt(dt, autoSubsteps(els, dt));
  sim.setProbes([{ id: probeId, q }]);
  sim.step(els, Math.round(tEnd / sim.dt));
  return { sim, t: sim.samples.t, y: sim.samples.ys[0] as number[] };
}

describe('resistance seen by a capacitor or inductor', () => {
  it('RC charging: the capacitor sees the 1k resistor (battery zeroed to a short)', () => {
    const els = build('RC charging');
    expectWithinHalfPercent(theveninResistance(els, els[3].id), 1000);
  });

  it('RLC: the inductor sees 10 ohm with the capacitor shorted, the capacitor sees an open', () => {
    const els = build('RLC oscillation');
    expectWithinHalfPercent(theveninResistance(els, els[3].id), 10);
    expect(theveninResistance(els, els[4].id)).toBeNull();
  });

  it('a capacitor across the R2 of a divider sees R1 || R2', () => {
    // Hand calc: 1k || 2k = 666.7 ohm, so tau = 666.7 * 1 uF = 0.6667 ms.
    const els = build('Voltage divider');
    els.push({ id: 'c', type: 'C', a: [10, 10], b: [10, 14], value: 1e-6 });
    expectWithinHalfPercent(theveninResistance(els, 'c'), 2000 / 3);
    expectWithinHalfPercent(fastestTimeScale(els), (2000 / 3) * 1e-6);
  });
});

describe('automatic time step', () => {
  it('rounds down to 1, 2, or 5 times a power of ten', () => {
    expect(niceFloor(0.001)).toBeCloseTo(0.001, 15);
    expect(niceFloor(3.7e-5)).toBeCloseTo(2e-5, 15);
    expect(niceFloor(9.9e-3)).toBeCloseTo(5e-3, 15);
  });

  it('is tau / 100 for the presets, and the default with no capacitors or inductors', () => {
    // RC: tau = 0.1 s -> 1 ms. RL: L/R = 1 ms -> 10 us. RLC: L/R = sqrt(LC) = 1 ms -> 10 us.
    expect(autoDt(build('RC charging'))).toBeCloseTo(1e-3, 15);
    expect(autoDt(build('RL circuit'))).toBeCloseTo(1e-5, 15);
    expect(autoDt(build('RLC oscillation'))).toBeCloseTo(1e-5, 15);
    expect(autoDt(build('Voltage divider'))).toBe(1e-3);
  });

  it('edited RC with C = 1 uF (tau = 1 ms) still reaches 63.2% at tau', () => {
    // With the old fixed 1 ms step this read 5(1 - 0.8^4) = 2.952 V, 6.6% low.
    // Hand calc: tau = 1000 * 1e-6 = 1 ms, Vc(tau) = 5(1 - 1/e) = 3.1606 V.
    const els = build('RC charging');
    els[3] = { ...els[3], value: 1e-6 };
    expect(autoDt(els)).toBeCloseTo(1e-5, 15);
    const { t, y } = runAuto(els, els[3].id, 'V', 1e-3);
    expect(t.at(-1)).toBeCloseTo(1e-3, 12);
    expectWithinHalfPercent(y.at(-1), 3.1606, 'Vc(tau)');
  });

  it('an LC loop built from scratch oscillates: Vc = V(1 - cos(w t)) for 10 periods', () => {
    // Hand calc: w = 1/sqrt(1e-3 * 1e-6) = 31623 rad/s, period 0.1987 ms.
    // Vc peaks at 2 * 5 = 10 V at t = pi/w = 99.35 us and returns to 0 at 2 pi / w = 198.7 us.
    // Backward Euler damps it numerically, so the board adds substeps to stay within 0.5% of the
    // 10 V swing for the first 10 periods.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 6], value: 5 },
      { id: 'l', type: 'L', a: [0, 0], b: [6, 0], value: 1e-3 },
      { id: 'c', type: 'C', a: [6, 0], b: [6, 6], value: 1e-6 },
      { id: 'w', type: 'W', a: [6, 6], b: [0, 6], value: 0 },
      { id: 'g', type: 'GND', a: [0, 6], b: [0, 6], value: 0 },
    ];
    const w = 1 / Math.sqrt(1e-3 * 1e-6);
    // Peak value and time from a one period run, so the scope buffer is never thinned
    // (about 1000 samples, 0.2 us apart, well inside the 0.5% = 0.5 us window).
    const one = runAuto(els, 'c', 'V', (2 * Math.PI) / w);
    const peak = Math.max(...one.y);
    expectWithinHalfPercent(peak, 10, 'first peak');
    expectWithinHalfPercent(one.t[one.y.indexOf(peak)], Math.PI / w, 'peak time');
    // Whole curve over 10 periods.
    const { t, y } = runAuto(els, 'c', 'V', (20 * Math.PI) / w);
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - 5 * (1 - Math.cos(w * ti))))));
    expect(worst / 10).toBeLessThanOrEqual(5e-3);
  });

  it('two capacitors in parallel charge with tau = R(C1 + C2)', () => {
    // Hand calc: C = 1 uF + 1 uF = 2 uF, tau = 1000 * 2e-6 = 2 ms, Vc(tau) = 5(1 - 1/e) = 3.1606 V.
    // Before the fix both capacitors looked shorted by each other and dt fell back to 1 ms.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 6], value: 5 },
      { id: 'r', type: 'R', a: [0, 0], b: [6, 0], value: 1000 },
      { id: 'c1', type: 'C', a: [6, 0], b: [6, 6], value: 1e-6 },
      { id: 'w1', type: 'W', a: [6, 0], b: [9, 0], value: 0 },
      { id: 'c2', type: 'C', a: [9, 0], b: [9, 6], value: 1e-6 },
      { id: 'w2', type: 'W', a: [9, 6], b: [6, 6], value: 0 },
      { id: 'w3', type: 'W', a: [6, 6], b: [0, 6], value: 0 },
      { id: 'g', type: 'GND', a: [0, 6], b: [0, 6], value: 0 },
    ];
    expect(autoDt(els)).toBeLessThanOrEqual(2e-5);
    const { t, y } = runAuto(els, 'c1', 'V', 0.01);
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - 5 * (1 - Math.exp(-ti / 2e-3))))));
    expect(worst / 5).toBeLessThanOrEqual(5e-3);
    expectWithinHalfPercent(y[t.findIndex((ti) => ti >= 2e-3 - 1e-12)], 3.1606, 'Vc(tau)');
  });

  it('two inductors in series rise with tau = (L1 + L2)/R', () => {
    // Hand calc: L = 0.1 + 0.1 = 0.2 H, tau = 0.2 / 100 = 2 ms, I(tau) = 0.05(1 - 1/e) = 31.606 mA.
    // Before the fix each inductor saw the other as an open circuit and dt fell back to 1 ms.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 6], value: 5 },
      { id: 'r', type: 'R', a: [0, 0], b: [4, 0], value: 100 },
      { id: 'l1', type: 'L', a: [4, 0], b: [8, 0], value: 0.1 },
      { id: 'l2', type: 'L', a: [8, 0], b: [8, 6], value: 0.1 },
      { id: 'w', type: 'W', a: [8, 6], b: [0, 6], value: 0 },
      { id: 'g', type: 'GND', a: [0, 6], b: [0, 6], value: 0 },
    ];
    expect(autoDt(els)).toBeLessThanOrEqual(2e-5);
    const { t, y } = runAuto(els, 'l1', 'I', 0.01);
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - 0.05 * (1 - Math.exp(-ti / 2e-3))))));
    expect(worst / 0.05).toBeLessThanOrEqual(5e-3);
    expectWithinHalfPercent(y[t.findIndex((ti) => ti >= 2e-3 - 1e-12)], 0.031606, 'I(tau)');
  });

  it('series RLC with a small R keeps the sqrt(LC) step instead of a fake R*C scale', () => {
    // RLC preset with R = 1 ohm. Real time scales: sqrt(LC) = 1 ms and L/R = 10 ms, so
    // dt = 1 ms / 100 = 10 us. Shorting the inductor while testing the capacitor would give
    // C*R = 0.1 ms and dt = 1 us, ten times too slow to watch.
    const els = build('RLC oscillation');
    els[2] = { ...els[2], value: 1 };
    expect(theveninResistance(els, els[4].id, 'slow')).toBeNull();
    expect(autoDt(els)).toBeCloseTo(1e-5, 15);
    els[2] = { ...els[2], value: 0.01 };
    expect(autoDt(els)).toBeCloseTo(1e-5, 15);
  });

  it('series RLC with R = 1 ohm rings as theory says on the automatic step', () => {
    // Hand calc: alpha = R/2L = 50 /s, wd = sqrt(1000^2 - 50^2) = 998.75 rad/s.
    // Vc = 5[1 - e^(-alpha t)(cos wd t + (alpha/wd) sin wd t)], swing about 10 V.
    // Run 20 ms (about 3 periods); error within 0.5% of the 10 V swing.
    const els = build('RLC oscillation');
    els[2] = { ...els[2], value: 1 };
    const { t, y } = runAuto(els, els[4].id, 'V', 0.02);
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - rlcStepVc(ti, 5, 1, 0.01, 100e-6)))));
    expect(worst / 10).toBeLessThanOrEqual(5e-3);
  });

  it('a parallel LC tank fed through a large R keeps the sqrt(LC) step', () => {
    // 5 V -> 10k -> (10 mH || 1 uF) to ground. sqrt(LC) = 1e-4 s, so dt = 1 us.
    // Opening the capacitor while testing the inductor would give L/R = 1 us and dt = 10 ns.
    const els: CircuitElement[] = [
      { id: 'v', type: 'V', a: [0, 0], b: [0, 6], value: 5 },
      { id: 'r', type: 'R', a: [0, 0], b: [6, 0], value: 10_000 },
      { id: 'l', type: 'L', a: [6, 0], b: [6, 6], value: 10e-3 },
      { id: 'w1', type: 'W', a: [6, 0], b: [9, 0], value: 0 },
      { id: 'c', type: 'C', a: [9, 0], b: [9, 6], value: 1e-6 },
      { id: 'w2', type: 'W', a: [9, 6], b: [6, 6], value: 0 },
      { id: 'w3', type: 'W', a: [6, 6], b: [0, 6], value: 0 },
      { id: 'g', type: 'GND', a: [0, 6], b: [0, 6], value: 0 },
    ];
    expect(autoDt(els)).toBeCloseTo(1e-6, 15);

    // Run it. Hand calc from KCL at the tank: v'' + v'/(RC) + v/(LC) = 0, v(0) = 0,
    // v'(0) = (5 V / 10k) / 1 uF = 500 V/s. So v = (500/wd) e^(-50 t) sin(wd t) with
    // wd = sqrt(1e8 - 50^2) = 9999.9 rad/s. First peak 49.61 mV near 157 us.
    const wd = Math.sqrt(1e8 - 2500);
    const f = (s: number) => (500 / wd) * Math.exp(-50 * s) * Math.sin(wd * s);
    const { t, y } = runAuto(els, 'c', 'V', 1e-3); // about 1.6 periods
    expectWithinHalfPercent(Math.max(...y), 0.04961, 'first peak');
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - f(ti)))));
    expect(worst / 0.04961).toBeLessThanOrEqual(5e-3);
  });

  it('uses more substeps only for circuits with both an inductor and a capacitor', () => {
    expect(autoSubsteps(build('RC charging'), 1e-3)).toBe(4);
    // LC loop: hMax = 0.005 / (10 pi) * sqrt(1e-9) = 5.03e-9 s, dt = 2e-7 s -> 40 substeps.
    const lc: CircuitElement[] = [
      { id: 'l', type: 'L', a: [0, 0], b: [1, 0], value: 1e-3 },
      { id: 'c', type: 'C', a: [1, 0], b: [0, 0], value: 1e-6 },
    ];
    expect(autoSubsteps(lc, 2e-7)).toBe(40);
    expect(autoSubsteps(lc, 1)).toBe(64);
  });

  it('overdamped RLC (R = 50 ohm) loop current matches theory within 0.5% of its peak', () => {
    // Hand calc: alpha = 2500 /s, s1,2 = -2500 +- sqrt(2500^2 - 1000^2) = -208.7, -4791 /s.
    // i = V/(L(s1 - s2)) (e^(s1 t) - e^(s2 t)) peaks at t = ln(s2/s1)/(s1 - s2) = 0.6838 ms, i_max = 90.47 mA.
    const els = build('RLC oscillation');
    els[2] = { ...els[2], value: 50 };
    const f = (s: number) => rlcStepCurrent(s, 5, 50, 0.01, 100e-6);
    const s1 = -2500 + Math.sqrt(2500 ** 2 - 1000 ** 2);
    const s2 = -2500 - Math.sqrt(2500 ** 2 - 1000 ** 2);
    const tp = Math.log(s2 / s1) / (s1 - s2);
    expectWithinHalfPercent(f(tp), 0.09047, 'analytic peak');
    const { t, y } = runAuto(els, els[2].id, 'I', 0.01);
    let worst = 0;
    t.forEach((ti, k) => (worst = Math.max(worst, Math.abs(y[k] - f(ti)))));
    expect(worst / 0.09047).toBeLessThanOrEqual(5e-3);
  });
});

describe('store switches to the automatic step on edit', () => {
  const s = () => useCircuitStore.getState();
  beforeEach(() => s().loadPreset('RL circuit'));

  it('keeps the preset step until the first edit, then uses autoDt and keeps the clock', () => {
    expect(s().dt).toBe(2e-5);
    s().advance(10);
    expect(s().sim.t).toBeCloseTo(2e-4, 15);
    const r = s().elements[2];
    s().update(r.id, { value: 50 }); // tau = L/R = 2 ms -> 20 us
    expect(s().dt).toBeCloseTo(2e-5, 15);
    s().update(r.id, { value: 1000 }); // tau = 0.1 ms -> 1 us
    expect(s().dt).toBeCloseTo(1e-6, 15);
    expect(s().sim.dt).toBe(s().dt);
    s().advance(10);
    expect(s().sim.t).toBeCloseTo(2e-4 + 1e-5, 15);
  });
});
