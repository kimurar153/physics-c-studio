import { beforeEach, describe, expect, it } from 'vitest';
import { countsAsCorrect, fmtPct, gradePrediction, gradedReading, isZeroEnough, zeroFloor } from '../src/board/predict';
import { PRESETS } from '../src/sim/presets';
import { INSTANT_FACTOR, Simulation } from '../src/sim/simulation';
import { solveSteady } from '../src/sim/steady';
import { isRevealed, showsHints } from '../src/board/boardModel';
import { solveCircuit } from '../src/sim/solver';
import { useCircuitStore } from '../src/store/circuitStore';

const store = () => useCircuitStore.getState();

describe('grading a prediction', () => {
  // Hand calc for the divider preset: R2 = 2k of 3k across 9 V, so V(R2) = 6 V, I = 3 mA.
  it('an exact prediction of the divider midpoint is correct with 0% error', () => {
    store().loadPreset('Voltage divider');
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    const actual = solveCircuit(store().elements).elV[r2.id];
    const g = gradePrediction(6, actual);
    expect(g.verdict).toBe('correct');
    expect(g.errorPct!).toBeLessThan(0.5);
  });

  it('uses 5% for correct and 20% for close', () => {
    expect(gradePrediction(5.8, 6)).toMatchObject({ verdict: 'correct' }); // 3.3%
    expect(gradePrediction(6.3, 6)).toMatchObject({ verdict: 'correct' }); // exactly 5%
    expect(gradePrediction(5, 6)).toMatchObject({ verdict: 'close' }); // 16.7%
    expect(gradePrediction(3, 6)).toMatchObject({ verdict: 'off' }); // 50%
    expect(gradePrediction(0.003, 0.003).errorPct).toBeCloseTo(0, 12);
    expect(gradePrediction(5, 6).errorPct).toBeCloseTo(100 / 6, 9);
  });

  it('grades the size and flags a wrong sign separately', () => {
    expect(gradePrediction(-6, 6)).toEqual({ verdict: 'correct', errorPct: 0, wrongSign: true });
    expect(gradePrediction(6, 6).wrongSign).toBe(false);
  });

  it('a wrong sign does not count toward the score', () => {
    expect(countsAsCorrect(gradePrediction(6, 6))).toBe(true);
    expect(countsAsCorrect(gradePrediction(-6, 6))).toBe(false);
    expect(countsAsCorrect(gradePrediction(5, 6))).toBe(false);
  });

  it('shows error percents without exponent notation', () => {
    expect(fmtPct(0.01)).toBe('0');
    expect(fmtPct(3.333)).toBe('3.3');
    expect(fmtPct(150)).toBe('150');
    expect(fmtPct(1000)).toBe('1000');
  });

  it('handles a reading of zero', () => {
    expect(gradePrediction(0, 0)).toEqual({ verdict: 'correct', errorPct: null, wrongSign: false });
    expect(gradePrediction(1, 1e-12)).toEqual({ verdict: 'off', errorPct: null, wrongSign: false });
  });
});

describe('predict mode in the store', () => {
  beforeEach(() => {
    store().loadPreset('Voltage divider');
    store().setPredictMode(true);
  });

  it('hides readings until a part is predicted, and hides board-wide hints', () => {
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    const view = () => ({ predictMode: store().predictMode, revealAll: store().revealAll, predictions: store().predictions });
    expect(isRevealed(r2.id, view())).toBe(false);
    expect(showsHints(view())).toBe(false);
    store().submitPrediction(r2.id, 'V', 6, 6, null);
    expect(isRevealed(r2.id, view())).toBe(true);
    expect(showsHints(view())).toBe(false);
    store().setRevealAll(true);
    expect(showsHints(view())).toBe(true);
  });

  it('clears predictions when the circuit changes, since the answers change', () => {
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    store().submitPrediction(r2.id, 'V', 6, 6, null);
    store().update(r2.id, { value: 4000 });
    expect(store().predictions).toEqual({});
  });

  it('reveals each quantity on its own, so one prediction does not give away the other', () => {
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    const view = () => ({ predictMode: true, revealAll: false, predictions: store().predictions });
    store().submitPrediction(r2.id, 'V', 6, 6, null);
    expect(isRevealed(r2.id, view(), 'V')).toBe(true);
    expect(isRevealed(r2.id, view(), 'I')).toBe(false);
  });

  it('allows one try per part and quantity', () => {
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    store().submitPrediction(r2.id, 'V', 4, 6, null);
    store().submitPrediction(r2.id, 'V', 6, 6, null); // a second try after the reveal is ignored
    expect(store().predictions[`${r2.id}:V`].predicted).toBe(4);
  });

  it('a reading that exists only because the time step is not zero is graded as 0', () => {
    // Case found in review: at t = 0 an uncharged capacitor read 50 nV (5 V * h / RC), so a correct
    // prediction of 0 was marked 100% off. Its current is a real 5 mA = 5 V / 1k.
    const p = PRESETS.find((x) => x.name === 'RC charging')!;
    const els = p.build();
    const sim = new Simulation(p.dt);
    const read = (id: string, q: 'elV' | 'elI') => gradedReading(sim.instant(els)[q][id]!, sim.finerInstant(els).result[q][id]!);
    const [r, c] = [els.find((e) => e.type === 'R')!, els.find((e) => e.type === 'C')!];
    expect(Math.abs(sim.instant(els).elV[c.id])).toBeGreaterThan(1e-9);
    expect(read(c.id, 'elV')).toBe(0);
    expect(gradePrediction(0, read(c.id, 'elV')).verdict).toBe('correct');
    expect(gradePrediction(5, read(c.id, 'elV')).verdict).toBe('off');
    expect(read(r.id, 'elI')).toBeCloseTo(5e-3, 9);
    expect(read(r.id, 'elV')).toBeCloseTo(5, 6);
    // A real reading is left alone: after one step the capacitor holds about 50 mV.
    sim.step(els, 1);
    expect(read(c.id, 'elV')).toBe(sim.instant(els).elV[c.id]);
    // An inductor at t = 0: its current is 0 and its voltage is the full 5 V.
    const q = PRESETS.find((x) => x.name === 'RL circuit')!;
    const rl = q.build();
    const s2 = new Simulation(q.dt);
    const L = rl.find((e) => e.type === 'L')!;
    expect(gradedReading(s2.instant(rl).elI[L.id]!, s2.finerInstant(rl).result.elI[L.id]!)).toBe(0);
    expect(gradedReading(s2.instant(rl).elV[L.id], s2.finerInstant(rl).result.elV[L.id])).toBeCloseTo(5, 4);
  });

  it('a prediction of 0 counts only below what leakage or round-off can leave', () => {
    type T = 'V' | 'R' | 'GND' | 'C' | 'L' | 'W';
    const part = (id: string, type: T, a: [number, number], b: [number, number], value = 0) => ({ id, type, a, b, value });
    const none = () => ({ v: false, i: false });
    const floorOf = (els: ReturnType<typeof part>[], r: ReturnType<typeof solveSteady>, id: string, q: 'V' | 'I', h: number | null = null) =>
      zeroFloor(els.find((e) => e.id === id)!, q, els, r, none, h);

    // 12 V across 1k/2k and 2k/4k is balanced, so the 500 ohm bridge reads 0 V. Leakage leaves 1 nV.
    const bridge = [
      part('v', 'V', [0, 0], [0, 8], 12),
      part('r1', 'R', [0, 0], [4, 4], 1000),
      part('r2', 'R', [4, 4], [0, 8], 2000),
      part('r3', 'R', [0, 0], [8, 4], 2000),
      part('r4', 'R', [8, 4], [0, 8], 4000),
      part('x', 'R', [4, 4], [8, 4], 500),
      part('g', 'GND', [0, 8], [0, 8]),
    ];
    const r = solveSteady(bridge);
    expect(gradePrediction(0, r.elV.x).verdict).toBe('off'); // without the rule
    expect(isZeroEnough(0, r.elV.x, floorOf(bridge, r, 'x', 'V'))).toBe(true);
    expect(isZeroEnough(0, r.elV.r2, floorOf(bridge, r, 'r2', 'V'))).toBe(false); // 8 V
    expect(isZeroEnough(0, r.elI.r1!, floorOf(bridge, r, 'r1', 'I'))).toBe(false); // 4 mA
    expect(isZeroEnough(1e-9, r.elV.x, floorOf(bridge, r, 'x', 'V'))).toBe(false); // only an exact 0

    // Found in review: 1000 V, 1k, then 1 uF and 3 uF in series. In DC no current flows, but leakage
    // shows 1.7 nA in the resistor.
    const hv = [
      part('v', 'V', [0, 0], [0, 8], 1000),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('c1', 'C', [4, 0], [4, 4], 1e-6),
      part('c2', 'C', [4, 4], [4, 8], 3e-6),
      part('w', 'W', [4, 8], [0, 8]),
      part('g', 'GND', [0, 8], [0, 8]),
    ];
    const rh = solveSteady(hv);
    expect(Math.abs(rh.elI.r!)).toBeGreaterThan(1e-9);
    expect(isZeroEnough(0, rh.elI.r!, floorOf(hv, rh, 'r', 'I'))).toBe(true);

    // Real small currents are not zero, whatever else is on the board: 12 V with a 0.01 ohm
    // internal resistance and a 10k load carries 1.2 mA, and the 1M in parallel
    // with the load carries 12 uA.
    const cell = [
      part('v', 'V', [0, 0], [0, 4], 12),
      part('ri', 'R', [0, 0], [4, 0], 0.01),
      part('load', 'R', [4, 0], [4, 4], 1e4),
      part('big', 'R', [4, 0], [8, 4], 1e6),
      part('w', 'W', [4, 4], [0, 4]),
      part('w2', 'W', [8, 4], [4, 4]),
      part('g', 'GND', [0, 4], [0, 4]),
    ];
    const rc = solveSteady(cell);
    expect(isZeroEnough(0, rc.elI.load!, floorOf(cell, rc, 'load', 'I'))).toBe(false);
    expect(isZeroEnough(0, rc.elI.big!, floorOf(cell, rc, 'big', 'I'))).toBe(false);

    // Time mode round-off: a settled capacitor next to one 10,000 times faster. Its current is
    // C dV / h with dV only round-off; the floor for C = 100 uF at h = 1e-13 s and 5 V is about 9 uA.
    const sim = new Simulation(1e-7);
    const h = sim.dt * INSTANT_FACTOR;
    const cap = part('c', 'C', [0, 0], [0, 1], 1e-4);
    const settled = { ok: true, nodeV: { a: 5, b: 0 }, elV: { c: 5 }, elI: { c: -4.44e-7 }, elP: {}, newState: { vC: {}, iL: {} } };
    expect(isZeroEnough(0, -4.44e-7, zeroFloor(cap, 'I', [cap], settled as never, none, h))).toBe(true);
    // But 31 nA in a 100 uF capacitor 12 time constants into RC charging (h = 1e-9 s) is real.
    expect(isZeroEnough(0, 3.1e-8, zeroFloor(cap, 'I', [cap], settled as never, none, 1e-9))).toBe(false);
  });

  it('switching DC and Time mode, or resetting the clock, clears predictions', () => {
    // Hand calc: in DC the RC capacitor carries 0 A; at t = 0 in Time mode it carries 5 mA.
    // A DC prediction must not be graded against the Time mode value.
    store().loadPreset('RC charging');
    store().setPredictMode(true);
    store().setMode('dc');
    const c = store().elements[3];
    store().submitPrediction(c.id, 'I', 0, 0, null);
    store().setMode('tran');
    expect(store().predictions).toEqual({});
    store().submitPrediction(c.id, 'I', 5e-3, 5e-3, 0);
    store().resetSim();
    expect(store().predictions).toEqual({});
  });

  it('after Reveal all, predictions are closed until the circuit changes', () => {
    // Case found in review: reveal R2 = 6 V and 3 mA, hide again, then type them in for a perfect score.
    const r2 = store().elements.find((e) => e.type === 'R' && e.value === 2000)!;
    store().setRevealAll(true);
    store().setRevealAll(false);
    store().submitPrediction(r2.id, 'V', 6, 6, null);
    store().submitPrediction(r2.id, 'I', 3e-3, 3e-3, null);
    expect(store().predictions).toEqual({});
    // A change to the circuit opens predicting again.
    store().update(r2.id, { value: 4000 });
    store().submitPrediction(r2.id, 'V', 7.2, 7.2, null);
    expect(Object.keys(store().predictions)).toEqual([`${r2.id}:V`]);
  });

  it('turning predict mode off shows everything again', () => {
    store().setPredictMode(false);
    expect(isRevealed('anything', { predictMode: false, revealAll: false, predictions: {} })).toBe(true);
  });
});
