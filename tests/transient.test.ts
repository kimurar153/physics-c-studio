import { beforeEach, describe, expect, it } from 'vitest';
import { PRESETS } from '../src/sim/presets';
import { MAX_SAMPLES, Simulation } from '../src/sim/simulation';
import { rcCharge, rcDischarge, rlcStepCurrent, rlcStepVc, rlRise } from '../src/sim/analytic';
import type { CircuitElement } from '../src/sim/types';
import { useCircuitStore } from '../src/store/circuitStore';

const HALF_PERCENT = 5e-3;

/** |got - want| within 0.5% of `scale` (the full scale of the curve, such as the source voltage). */
function expectWithinScale(got: number | null | undefined, want: number, scale: number, what = '') {
  expect(got, `${what} missing`).toBeTypeOf('number');
  const err = Math.abs((got as number) - want) / scale;
  expect(err, `${what} got ${got}, want ${want}`).toBeLessThanOrEqual(HALF_PERCENT);
}
const expectWithinHalfPercent = (got: number | null | undefined, want: number, what = '') =>
  expectWithinScale(got, want, Math.abs(want), what);

const preset = (name: string) => {
  const p = PRESETS.find((q) => q.name === name);
  if (!p) throw new Error(name);
  return { p, els: p.build() };
};

/** Run a preset in a Simulation exactly as the board does, probing one part. */
function runPreset(name: string, idx: number, q: 'V' | 'I', tEnd: number, mutate?: (els: CircuitElement[]) => void) {
  const { p, els } = preset(name);
  mutate?.(els);
  const sim = new Simulation(p.dt);
  sim.setProbes([{ id: els[idx].id, q }]);
  sim.step(els, Math.round(tEnd / p.dt));
  return { sim, els, t: sim.samples.t, y: sim.samples.ys[0] };
}

/** Largest error over the whole recorded curve, as a fraction of scale. */
function maxCurveError(t: number[], y: (number | null)[], f: (t: number) => number, scale: number) {
  let worst = 0;
  t.forEach((ti, k) => {
    worst = Math.max(worst, Math.abs((y[k] as number) - f(ti)) / scale);
  });
  return worst;
}

describe('presets match their analytic curves at the board time step', () => {
  it('RC charging: Vc(t) = 5(1 - e^(-t/0.1 s)) for 0 to 5 tau', () => {
    const { t, y } = runPreset('RC charging', 3, 'V', 0.5);
    expect(t.length).toBe(501);
    expect(maxCurveError(t, y, (s) => rcCharge(s, 5, 1000, 100e-6), 5)).toBeLessThanOrEqual(HALF_PERCENT);
    // Hand calc at t = tau = RC = 0.1 s: 5(1 - 1/e) = 3.1606 V.
    expectWithinHalfPercent(y[100], 3.1606, 'Vc(tau)');
  });

  it('RL: I(t) = 0.05(1 - e^(-t/1 ms)) for 0 to 5 tau', () => {
    const { t, y } = runPreset('RL circuit', 3, 'I', 5e-3);
    expect(maxCurveError(t, y, (s) => rlRise(s, 5, 100, 0.1), 0.05)).toBeLessThanOrEqual(HALF_PERCENT);
    // Hand calc at tau = L/R = 1 ms: 0.05(1 - 1/e) = 31.606 mA.
    expectWithinHalfPercent(y[50], 0.031606, 'I(tau)');
  });

  it('RLC: capacitor voltage follows the underdamped step response for 30 ms', () => {
    const { t, y } = runPreset('RLC oscillation', 4, 'V', 0.03);
    expect(maxCurveError(t, y, (s) => rlcStepVc(s, 5, 10, 0.01, 100e-6), 5)).toBeLessThanOrEqual(HALF_PERCENT);
    // Hand calc: alpha = R/2L = 500 /s, wd = sqrt(1000^2 - 500^2) = 866.0 rad/s.
    // First peak at t = pi/wd = 3.628 ms, Vc = 5(1 + e^(-alpha pi / wd)) = 5(1 + e^(-1.8138)) = 5.8151 V.
    const peak = Math.max(...(y as number[]));
    expectWithinHalfPercent(peak, 5.8151, 'first peak');
    // Peak time within 0.5% of pi/wd = 3.6276 ms (the scope samples every 0.02 ms).
    const tPeak = t[(y as number[]).indexOf(peak)];
    expectWithinHalfPercent(tPeak, Math.PI / 866.03, 'first peak time');
  });

  it('RLC: loop current follows (V / wd L) e^(-alpha t) sin(wd t)', () => {
    const { t, y } = runPreset('RLC oscillation', 2, 'I', 0.03);
    // Full scale is the real peak of the current, not the envelope V/(wd L) = 0.5774 A.
    // di/dt = 0 where tan(wd t) = wd/alpha = sqrt(3), so wd t = pi/3 and t = 1.2092 ms:
    // i_max = 0.57735 * e^(-500 * 0.0012092) * sin(pi/3) = 0.57735 * 0.54629 * 0.86603 = 0.27315 A.
    const iMax = 0.27315;
    expectWithinHalfPercent(Math.max(...(y as number[])), iMax, 'peak current');
    expect(maxCurveError(t, y, (s) => rlcStepCurrent(s, 5, 10, 0.01, 100e-6), iMax)).toBeLessThanOrEqual(HALF_PERCENT);
  });

  it('RLC with R = 20 ohm is critically damped: Vc = V(1 - e^(-at)(1 + at))', () => {
    // Hand calc: critical R = 2 sqrt(L/C) = 2 sqrt(0.01 / 1e-4) = 20 ohm, alpha = 1000 /s.
    const { t, y } = runPreset('RLC oscillation', 4, 'V', 0.02, (els) => {
      els[2] = { ...els[2], value: 20 };
    });
    const f = (s: number) => 5 * (1 - Math.exp(-1000 * s) * (1 + 1000 * s));
    expect(maxCurveError(t, y, f, 5)).toBeLessThanOrEqual(HALF_PERCENT);
    expect(Math.max(...(y as number[]))).toBeLessThanOrEqual(5 * 1.005); // no overshoot
  });

  it('RLC with R = 50 ohm is overdamped', () => {
    const { t, y } = runPreset('RLC oscillation', 4, 'V', 0.03, (els) => {
      els[2] = { ...els[2], value: 50 };
    });
    expect(maxCurveError(t, y, (s) => rlcStepVc(s, 5, 50, 0.01, 100e-6), 5)).toBeLessThanOrEqual(HALF_PERCENT);
  });
});

describe('switches during a run', () => {
  it('RC discharge: after S1 opens and S2 closes, Vc decays with tau2 = R2 C = 0.2 s', () => {
    const { p, els } = preset('RC discharge');
    const c = els[3];
    const sim = new Simulation(p.dt);
    sim.setProbes([{ id: c.id, q: 'V' }]);
    sim.step(els, 500); // 5 tau of charging
    const v0 = sim.samples.ys[0].at(-1) as number;
    // Hand calc: 5(1 - e^-5) = 4.9663 V.
    expectWithinHalfPercent(v0, 4.9663, 'charged');

    const flipped = els.map((e) => (e.type === 'SW' ? { ...e, closed: !e.closed } : e));
    const start = sim.samples.t.length;
    sim.step(flipped, 600); // 3 tau2
    const t = sim.samples.t.slice(start).map((s) => s - 0.5);
    const y = sim.samples.ys[0].slice(start);
    expect(maxCurveError(t, y, (s) => rcDischarge(s, v0, 2000, 100e-6), v0)).toBeLessThanOrEqual(HALF_PERCENT);
    // Hand calc: after one tau2, V0/e = 1.8270 V.
    expectWithinHalfPercent(y[199], v0 / Math.E, 'Vc(tau2)');
  });

  it('opening the switch mid charge holds the capacitor voltage', () => {
    const { p, els } = preset('RC charging');
    const sim = new Simulation(p.dt);
    sim.step(els, 100);
    const held = sim.instant(els).elV[els[3].id];
    const open = els.map((e) => (e.type === 'SW' ? { ...e, closed: false } : e));
    sim.step(open, 200);
    const r = sim.instant(open);
    expectWithinHalfPercent(r.elV[els[3].id], held, 'held voltage');
    expect(Math.abs(r.elI[els[2].id] as number)).toBeLessThan(1e-9);
  });
});

describe('instant solve', () => {
  it('at t = 0 an uncharged capacitor acts like a wire', () => {
    // Hand calc: Vc = 0, so all 5 V is across 1k: I = 5 mA.
    const { p, els } = preset('RC charging');
    const r = new Simulation(p.dt).instant(els);
    expectWithinHalfPercent(r.elI[els[2].id], 0.005, 'I(R)');
    expect(Math.abs(r.elV[els[3].id])).toBeLessThan(1e-6);
  });

  it('at t = 0 an inductor with no current acts like an open switch', () => {
    // Hand calc: I = 0, so no drop across R and the full 5 V is across L.
    const { p, els } = preset('RL circuit');
    const r = new Simulation(p.dt).instant(els);
    expect(Math.abs(r.elI[els[3].id] as number)).toBeLessThan(1e-6);
    expectWithinHalfPercent(r.elV[els[3].id], 5, 'V(L)');
  });

  it('matches the last step result mid run', () => {
    const { p, els } = preset('RLC oscillation');
    const sim = new Simulation(p.dt);
    const last = sim.step(els, 137)!;
    const now = sim.instant(els);
    for (const e of els) {
      if (e.type === 'GND') continue;
      expect(Math.abs(now.elV[e.id] - last.elV[e.id])).toBeLessThan(1e-4);
    }
  });
});

describe('simulation bookkeeping', () => {
  it('keeps the clock exact and records one sample per step plus t = 0', () => {
    const { p, els } = preset('RC charging');
    const sim = new Simulation(p.dt);
    sim.setProbes([{ id: els[3].id, q: 'V' }]);
    sim.step(els, 250);
    expect(sim.t).toBe(0.25);
    expect(sim.samples.t[0]).toBe(0);
    expect(sim.samples.t).toHaveLength(251);
  });

  it('tracks the peak current since reset for scaling the dots', () => {
    // Hand calc: RC charging peaks at t = 0 with 5 V / 1k = 5 mA.
    const { p, els } = preset('RC charging');
    const sim = new Simulation(p.dt);
    sim.step(els, 300);
    expectWithinHalfPercent(sim.peakI, 0.005, 'peak');
    sim.reset();
    expect(sim.peakI).toBe(0);
  });

  it('thins old samples instead of dropping history', () => {
    const { p, els } = preset('RC charging');
    const sim = new Simulation(p.dt);
    sim.setProbes([{ id: els[3].id, q: 'V' }]);
    sim.step(els, MAX_SAMPLES + 500);
    const t = sim.samples.t;
    expect(t.length).toBeLessThanOrEqual(MAX_SAMPLES);
    expect(t[0]).toBe(0);
    expect(t.at(-1)).toBeCloseTo((MAX_SAMPLES + 500) * p.dt, 9);
    for (let k = 1; k < t.length; k++) expect(t[k]).toBeGreaterThan(t[k - 1]);
  });

  it('a probe added mid run has gaps before it existed and can read wire current', () => {
    // Hand calc: at t = 0 the closed switch carries 5 / 1000 = 5 mA.
    const { p, els } = preset('RC charging');
    const sim = new Simulation(p.dt);
    sim.setProbes([{ id: els[3].id, q: 'V' }]);
    sim.step(els, 10);
    sim.setProbes([
      { id: els[3].id, q: 'V' },
      { id: els[1].id, q: 'I' },
    ]);
    sim.step(els, 1);
    expect(sim.samples.ys[1].slice(0, 11).every((v) => v === null)).toBe(true);
    // I at t = 11 ms: 5 mA e^(-0.011/0.1) = 4.479 mA.
    expectWithinHalfPercent(sim.samples.ys[1][11], 0.005 * Math.exp(-0.11), 'switch current');
  });
});

describe('board store drives the simulation', () => {
  const s = () => useCircuitStore.getState();
  beforeEach(() => s().loadPreset('RC charging'));

  it('loading a transient preset sets Time mode and puts its theory part on the scope', () => {
    expect(s().mode).toBe('tran');
    expect(s().probes).toEqual([{ id: s().elements[3].id, q: 'V' }]);
    expect(s().intact).toBe(true);
  });

  it('advance moves the clock and pauses on a solver error', () => {
    s().advance(100);
    expect(s().sim.t).toBeCloseTo(0.1, 12);
    s().resetSim();
    expect(s().sim.t).toBe(0);
    // A battery shorted by a wire cannot be solved.
    const v = s().elements[0];
    s().setTool('W');
    s().placeAt(v.a);
    s().placeAt(v.b);
    s().play();
    s().advance(1);
    expect(s().running).toBe(false);
    expect(s().sim.error).toBe(true);
  });

  it('editing marks the preset as changed and removing a part removes its trace', () => {
    const c = s().elements[3];
    s().update(c.id, { value: 200e-6 });
    expect(s().intact).toBe(false);
    s().remove(c.id);
    expect(s().probes).toEqual([]);
  });

  it('allows at most three traces and no duplicates', () => {
    const [v, sw, r] = s().elements;
    s().addProbe({ id: v.id, q: 'I' });
    s().addProbe({ id: v.id, q: 'I' });
    s().addProbe({ id: sw.id, q: 'I' });
    s().addProbe({ id: r.id, q: 'V' });
    expect(s().probes).toHaveLength(3);
  });

  it('switching to DC stops the run and resets the clock', () => {
    s().advance(10);
    s().play();
    s().setMode('dc');
    expect(s().running).toBe(false);
    expect(s().sim.t).toBe(0);
  });
});
