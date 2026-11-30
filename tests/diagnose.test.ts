import { describe, expect, it } from 'vitest';
import { diagnose, UNBOUNDED_CODES, type Problem } from '../src/sim/diagnose';
import { PRESETS } from '../src/sim/presets';
import { Simulation } from '../src/sim/simulation';
import { solveCircuit } from '../src/sim/solver';
import type { CircuitElement, ElementType, Point, SolveMode, SolveResult } from '../src/sim/types';
import { findArtifacts } from '../src/sim/artifacts';
import { flagsFor, fmtReading, readingsFor, NOT_REAL } from '../src/board/boardModel';
import { autoDt } from '../src/sim/timestep';

const part = (id: string, type: ElementType, a: Point, b: Point, value = 0, extra: Partial<CircuitElement> = {}) =>
  ({ id, type, a, b, value, ...extra }) as CircuitElement;
const gnd = (id: string, p: Point) => part(id, 'GND', p, p);

/** Diagnose with ids as labels, solving in the given mode. */
function check(els: CircuitElement[], mode: SolveMode = 'dc'): Problem[] {
  const r = solveCircuit(els, { mode, dt: 1e-3 });
  return diagnose(els, r, { mode });
}
const codes = (ps: Problem[]) => ps.map((p) => p.code);

/** Artifacts for a Time mode instant, exactly as the board computes them. */
function arts(els: CircuitElement[], sim: Simulation, r: SolveResult) {
  const problems = diagnose(els, r, { mode: 'tran', state: sim.state });
  return findArtifacts(els, r, problems, sim.finerInstant(els));
}

/** A plain loop: battery v (+ at top), wire, resistor r, wire back, ground. */
const loop = (): CircuitElement[] => [
  part('v', 'V', [0, 0], [0, 4], 9),
  part('w1', 'W', [0, 0], [4, 0]),
  part('r', 'R', [4, 0], [4, 4], 1000),
  part('w2', 'W', [4, 4], [0, 4]),
  gnd('g', [0, 4]),
];

describe('no false alarms', () => {
  it('every preset is clean in both DC and Time mode', () => {
    for (const p of PRESETS) {
      const els = p.build();
      for (const mode of ['dc', 'tran'] as const) {
        expect(check(els, mode), `${p.name} (${mode})`).toEqual([]);
      }
    }
  });

  it('a plain battery and resistor loop is clean', () => {
    expect(check(loop())).toEqual([]);
  });
});

describe('zero resistance loops', () => {
  it('a battery shorted by a wire is an error that names the battery', () => {
    const els = [...loop(), part('short', 'W', [0, 0], [0, 4])];
    const ps = diagnose(els, solveCircuit(els), { label: (id) => (id === 'v' ? 'V1' : id) });
    expect(ps).toHaveLength(1);
    expect(ps[0]).toMatchObject({ severity: 'error', code: 'short', parts: ['v'] });
    expect(ps[0].message).toContain('Battery V1 is shorted');
  });

  it('an ammeter straight across a battery is a short, with advice to put it in series', () => {
    const els = [...loop(), part('am', 'AM', [0, 0], [0, 4])];
    const [p] = check(els);
    expect(p.code).toBe('short');
    expect(new Set(p.parts)).toEqual(new Set(['v', 'am']));
    expect(p.message).toMatch(/Ammeter am is connected straight across battery v/);
  });

  it('two batteries in parallel fight', () => {
    const els = [...loop(), part('v2', 'V', [4, 0], [4, 4], 6)];
    const ps = check(els);
    expect(codes(ps)).toEqual(['fight']);
    expect(new Set(ps[0].parts)).toEqual(new Set(['v', 'v2']));
  });

  it('an inductor straight across a battery shorts it in DC but not in Time mode', () => {
    const els = [...loop(), part('l', 'L', [0, 0], [0, 4], 0.1)];
    const [p] = check(els, 'dc');
    expect(p.code).toBe('short');
    expect(p.message).toMatch(/inductor l acts like a wire/);
    expect(check(els, 'tran').filter((x) => x.severity === 'error')).toEqual([]);
  });

  it('two inductors in parallel form a zero resistance loop in DC', () => {
    // Battery -> 100 ohm -> (L1 || L2) -> back. Each inductor is a wire in steady state.
    const els = [
      part('v', 'V', [0, 0], [0, 4], 5),
      part('r', 'R', [0, 0], [4, 0], 100),
      part('l1', 'L', [4, 0], [4, 4], 0.1),
      part('w1', 'W', [4, 0], [6, 0]),
      part('l2', 'L', [6, 0], [6, 4], 0.1),
      part('w2', 'W', [6, 4], [4, 4]),
      part('w3', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const [p] = check(els, 'dc');
    expect(p.code).toBe('short');
    expect(new Set(p.parts)).toEqual(new Set(['l1', 'l2']));
  });
});

describe('current source with no path', () => {
  const withSource = (blocker: CircuitElement): CircuitElement[] => [
    part('i', 'I', [0, 4], [0, 0], 1e-3),
    part('w1', 'W', [0, 0], [2, 0]),
    blocker,
    part('r', 'R', [4, 0], [4, 4], 1000),
    part('w2', 'W', [4, 4], [0, 4]),
    gnd('g', [0, 4]),
  ];

  it('an open switch in its loop is an error that points at the switch', () => {
    const [p] = check(withSource(part('s', 'SW', [2, 0], [4, 0], 0, { closed: false })));
    expect(p).toMatchObject({ code: 'noPath', parts: ['i'] });
    expect(p.message).toContain('Check s.');
  });

  it('a capacitor blocks it in DC but not in Time mode', () => {
    const els = withSource(part('c', 'C', [2, 0], [4, 0], 1e-6));
    const [p] = check(els, 'dc');
    expect(p.code).toBe('noPath');
    expect(p.message).toContain('capacitor passes no current');
    expect(check(els, 'tran')).toEqual([]);
  });

  it('a closed switch is fine', () => {
    expect(check(withSource(part('s', 'SW', [2, 0], [4, 0], 0, { closed: true })))).toEqual([]);
  });
});

describe('floating parts and ground', () => {
  it('a resistor with one end touching nothing is reported', () => {
    const els = [...loop(), part('r2', 'R', [4, 0], [8, 0], 220)];
    const ps = check(els);
    expect(codes(ps)).toEqual(['dangling']);
    expect(ps[0].parts).toEqual(['r2']);
  });

  it('a second loop not connected to the grounded one is an island', () => {
    const island = [
      part('v2', 'V', [10, 0], [10, 4], 3),
      part('r2', 'R', [10, 0], [14, 0], 100),
      part('r3', 'R', [14, 0], [14, 4], 100),
      part('w', 'W', [14, 4], [10, 4]),
    ];
    const ps = check([...loop(), ...island]);
    expect(codes(ps)).toEqual(['island']);
    expect(new Set(ps[0].parts)).toEqual(new Set(['v2', 'r2', 'r3']));
  });

  it('no ground: names the battery whose − end becomes 0 V, or says arbitrary with none', () => {
    const noGround = loop().filter((e) => e.type !== 'GND');
    const ps = check(noGround);
    expect(codes(ps)).toEqual(['noGround']);
    expect(ps[0].message).toContain('the − end of v is treated as 0 V');
    const bare = [part('r', 'R', [0, 0], [4, 0], 100), part('r2', 'R', [4, 0], [0, 0], 100)];
    expect(check(bare)[0].message).toContain('an arbitrary point');
  });
});

describe('spark when an inductor current is cut off', () => {
  it('opening the RL switch at t = tau warns about a spark and the inspector says so', () => {
    // Hand calc: at tau, I = 0.05(1 - 1/e) = 31.6 mA flows in L. Opening the switch leaves the
    // inductor no path, so ideal V = L di/dt is unbounded; the board must not show a fake number.
    const p = PRESETS.find((x) => x.name === 'RL circuit')!;
    const els = p.build();
    const sim = new Simulation(p.dt);
    sim.step(els, Math.round(1e-3 / p.dt));
    const open = els.map((e) => (e.type === 'SW' ? { ...e, closed: false } : e));
    const r = sim.instant(open);
    const ps = diagnose(open, r, { mode: 'tran', state: sim.state });
    const spark = ps.find((x) => x.code === 'spark');
    expect(spark?.parts).toEqual([els[3].id]);
    expect(UNBOUNDED_CODES.has('spark')).toBe(true);
    // The inductor voltage depends on the solver's step: an artifact, not a number to show.
    const art = arts(open, sim, r);
    expect(art.v.has(els[3].id)).toBe(true);
    expect(readingsFor(els[3], r, {}, flagsFor(art, els[3].id)).voltage).toBe(NOT_REAL);
    // The battery's voltage is real.
    expect(art.v.has(els[0].id)).toBe(false);
    // With the switch closed there is no spark.
    expect(diagnose(els, sim.instant(els), { mode: 'tran' })).toEqual([]);
  });

  it('a real discharge path is physics, not a spark: 12 V, 10 ohm, 0.5 H with 100k across L', () => {
    // Hand calc: L sees R1 || R2 = 9.999 ohm, so tau = 0.5 / 9.999 = 50.0 ms and i -> 12/10 = 1.2 A.
    // After 4 tau, i = 1.2(1 - e^-4) = 1.178 A. Opening the switch sends that current through
    // R2, so V_L = -i R2 = -1.178e5 V. Large but real: no warning, and the number is shown.
    const els: CircuitElement[] = [
      part('v', 'V', [0, 0], [0, 6], 12),
      part('s', 'SW', [0, 0], [3, 0], 0, { closed: true }),
      part('r1', 'R', [3, 0], [6, 0], 10),
      part('l', 'L', [6, 0], [6, 6], 0.5),
      part('w1', 'W', [6, 0], [9, 0]),
      part('r2', 'R', [9, 0], [9, 6], 100e3),
      part('w2', 'W', [9, 6], [6, 6]),
      part('w3', 'W', [6, 6], [0, 6]),
      gnd('g', [0, 6]),
    ];
    const sim = new Simulation(5e-4);
    sim.step(els, 400); // 0.2 s = 4 tau
    const iL = sim.instant(els).elI.l as number;
    expect(Math.abs(iL - 1.2 * (1 - Math.exp(-4))) / 1.178).toBeLessThanOrEqual(5e-3);
    const open = els.map((e) => (e.id === 's' ? { ...e, closed: false } : e));
    const r = sim.instant(open);
    const ps = diagnose(open, r, { mode: 'tran', state: sim.state });
    expect(ps).toEqual([]);
    // V_L = -i R2 within 0.5%, and it does not depend on the step, so it is shown.
    expect(Math.abs(r.elV.l - -iL * 100e3) / (iL * 100e3)).toBeLessThanOrEqual(5e-3);
    expect(arts(open, sim, r).v.size).toBe(0);
    expect(readingsFor(els[3], r).voltage).toBe('-118 kV');
  });

  it('a current source forcing a fresh inductor is a "forced" warning, not a spark', () => {
    // 1 mA source -> 1k -> 0.1 H. At t = 0 the inductor holds 0 A, so the source forces a jump.
    const els: CircuitElement[] = [
      part('i', 'I', [0, 6], [0, 0], 1e-3),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('l', 'L', [4, 0], [4, 6], 0.1),
      part('w', 'W', [4, 6], [0, 6]),
      gnd('g', [0, 6]),
    ];
    // Use the board's own step (autoDt): the old voltage cutoff missed this case at that step.
    const sim = new Simulation(autoDt(els));
    const r = sim.instant(els);
    const ps = diagnose(els, r, { mode: 'tran', state: sim.state });
    expect(codes(ps)).toEqual(['forced']);
    expect(ps[0].message).toMatch(/forces the current through inductor l to jump/);
    expect(arts(els, sim, r).v.has('l')).toBe(true);
    // One step later the inductor carries the forced 1 mA, so nothing is wrong any more.
    sim.step(els, 1);
    const later = sim.instant(els);
    expect(Math.abs((later.elI.l as number) - 1e-3)).toBeLessThan(1e-9);
    expect(diagnose(els, later, { mode: 'tran', state: sim.state })).toEqual([]);
  });

  it('shows large readings as numbers unless they are flagged as artifacts', () => {
    expect(fmtReading(6, 'V')).toBe('6 V');
    expect(fmtReading(2e6, 'V')).toBe('2 MV'); // a 2 MV source is allowed
    expect(fmtReading(-2e6, 'V', true)).toBe(NOT_REAL);
  });
});

describe('Time mode impulses and series sources', () => {
  it('a battery straight across a capacitor warns about an impulse in Time mode only', () => {
    const els = [...loop(), part('c', 'C', [0, 0], [0, 4], 1e-6)];
    const ps = check(els, 'tran');
    expect(codes(ps)).toEqual(['impulse']);
    expect(new Set(ps[0].parts)).toEqual(new Set(['v', 'c']));
    expect(check(els, 'dc')).toEqual([]);
  });

  it('the impulse current is flagged as an artifact on the board step, but the voltages are real', () => {
    // Case found in review: 9 V straight across 1 uF printed "9 kA" (i = C V / h). The battery
    // forces the capacitor to 9 V at once, and the resistor still reads 9 V / 1k = 9 mA: both real.
    const els = [...loop(), part('c', 'C', [0, 0], [0, 4], 1e-6)];
    const sim = new Simulation(autoDt(els));
    const r = sim.instant(els);
    const art = arts(els, sim, r);
    expect(art.i.has('c')).toBe(true);
    expect(art.i.has('v')).toBe(true);
    expect(art.i.has('r')).toBe(false);
    expect(art.v.size).toBe(0);
    expect(readingsFor(els[5], r, {}, flagsFor(art, 'c')).current).toBe(NOT_REAL);
    expect(readingsFor(els[2], r, {}, flagsFor(art, 'r')).current).toBe('9 mA');
  });

  it('a normal RC or RLC run has no artifacts', () => {
    for (const name of ['RC charging', 'RLC oscillation']) {
      const p = PRESETS.find((x) => x.name === name)!;
      const els = p.build();
      const sim = new Simulation(p.dt);
      for (const [n, total] of [
        [0, 0],
        [1, 1],
        [49, 50],
      ]) {
        sim.step(els, n);
        const art = arts(els, sim, sim.instant(els));
        expect(art.v.size + art.i.size, `${name} after ${total} steps`).toBe(0);
      }
    }
  });

  it('after the impulse, the capacitor current is a real 0 and is not flagged', () => {
    // Round-off case found in review: 5 V across 1 uF plus a series RL branch (100 ohm, 10 mH).
    // After the first step the capacitor is charged and carries no current; round-off near zero
    // used to pass the 1/h test. The impulse warning stays (it describes the wiring).
    const els = [
      part('v', 'V', [0, 0], [0, 4], 5),
      part('c', 'C', [0, 0], [0, 4], 1e-6),
      part('r', 'R', [0, 0], [4, 0], 100),
      part('l', 'L', [4, 0], [4, 4], 0.01),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const sim = new Simulation(autoDt(els));
    expect(arts(els, sim, sim.instant(els)).i.has('c')).toBe(true); // the spike at t = 0
    let flagged = 0;
    for (let k = 0; k < 300; k++) {
      sim.step(els, 1);
      if (arts(els, sim, sim.instant(els)).i.has('c')) flagged++;
    }
    expect(flagged).toBe(0);
  });

  it('real large readings stay numbers even with a stuck source on the board', () => {
    // A 2 MV battery across 1M + 1M: V(R2) = 2e6 * 1e6 / 2e6 = 1 MV, and it is real. A stuck
    // 1 mA source elsewhere (behind an open switch) must not hide it.
    const els = [
      part('v', 'V', [0, 0], [0, 4], 2e6),
      part('r1', 'R', [0, 0], [4, 0], 1e6),
      part('r2', 'R', [4, 0], [4, 4], 1e6),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
      part('i', 'I', [0, 4], [8, 4], 1e-3),
      part('s', 'SW', [8, 4], [8, 0], 0, { closed: false }),
      part('w2', 'W', [8, 0], [4, 0]),
    ];
    const r = solveCircuit(els);
    const ps = diagnose(els, r);
    expect(codes(ps)).toContain('noPath');
    const art = findArtifacts(els, r, ps);
    expect(art.v.has('v')).toBe(false);
    expect(art.v.has('r2')).toBe(false);
    expect(readingsFor(els[2], r, {}, flagsFor(art, 'r2')).voltage).toBe('1 MV');
    // The stuck source's own voltage is meaningless, so it is flagged.
    expect(art.v.has('i')).toBe(true);
  });

  it('a tiny stuck source is flagged even though its voltage is only 1 kV', () => {
    // 1 nA behind an open switch sits at I / GMIN = 1e-9 / 1e-12 = 1000 V: set by the solver's
    // leakage conductance, not physics. The old 1 MV cutoff let it through.
    const els = [
      part('v', 'V', [0, 0], [0, 4], 5),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('w', 'W', [4, 0], [4, 4]),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
      part('i', 'I', [4, 4], [8, 4], 1e-9),
      part('s', 'SW', [8, 4], [8, 0], 0, { closed: false }),
      part('w3', 'W', [8, 0], [4, 0]),
    ];
    const r = solveCircuit(els);
    const art = findArtifacts(els, r, diagnose(els, r));
    expect(art.v.has('i')).toBe(true);
    expect(art.v.has('s')).toBe(true);
    expect(art.v.has('r')).toBe(false);
  });

  it('the spark warning still shows when leakage conductance outweighs the inductor (h/L < GMIN)', () => {
    // Case found in review: RL loop (5 V, 100 ohm, 100 mH, switch) on the same board as a fast
    // 1k / 1 nF RC branch (tau = 1 us), so autoDt = 1e-8 s and instant() uses h = 1e-14 s.
    // Then h/L = 1e-13 < GMIN = 1e-12, and the spark voltage stops scaling with h.
    // Known limitation (artifacts.ts): the spark voltage is then not flagged as "not a real
    // value", because it no longer grows on a finer step. The warning is what this checks.
    const els = [
      part('v', 'V', [0, 0], [0, 6], 5),
      part('s', 'SW', [0, 0], [3, 0], 0, { closed: true }),
      part('r', 'R', [3, 0], [6, 0], 100),
      part('l', 'L', [6, 0], [6, 6], 0.1),
      part('w', 'W', [6, 6], [0, 6]),
      gnd('g', [0, 6]),
      part('r2', 'R', [0, 0], [0, 9], 1000),
      part('c2', 'C', [0, 9], [0, 6], 1e-9),
    ];
    const sim = new Simulation(autoDt(els));
    expect(sim.dt).toBeCloseTo(1e-8, 20);
    sim.step(els, 2000); // let the inductor carry some current (20 us)
    expect(Math.abs(sim.instant(els).elI.l as number)).toBeGreaterThan(1e-6);
    const open = els.map((e) => (e.id === 's' ? { ...e, closed: false } : e));
    const r = sim.instant(open);
    expect(codes(diagnose(open, r, { mode: 'tran', state: sim.state }))).toContain('spark');
  });

  it('Time mode never flags real readings from stored energy, ramps, or many parallel paths', () => {
    // Review cases that refuted of the old "physical limit" check. Each board also has
    // a battery straight across a capacitor, so an impulse warning is present and artifacts are
    // checked.
    const impulse = [part('vi', 'V', [20, 0], [20, 4], 1), part('ci', 'C', [20, 0], [20, 4], 1e-6), gnd('gi', [20, 4])];

    // 1. Charge 100 uF through 1k from 10 V, then turn the battery down to 0.1 V.
    //    Hand calc: Vc = 10(1 - e^-10) = 9.9995 V, i_R = (0.1 - 9.9995)/1000 = -9.90 mA. Both real.
    const rc = [
      part('v', 'V', [0, 0], [0, 4], 10),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('c', 'C', [4, 0], [4, 4], 100e-6),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
      ...impulse,
    ];
    const sim = new Simulation(autoDt(rc));
    sim.step(rc, Math.round(1 / sim.dt));
    const lowered = rc.map((e) => (e.id === 'v' ? { ...e, value: 0.1 } : e));
    const r1 = sim.instant(lowered);
    expect(Math.abs((r1.elI.r as number) - (0.1 - 9.9995) / 1000) / 9.9e-3).toBeLessThan(5e-3);
    const a1 = arts(lowered, sim, r1);
    expect(a1.v.has('c') || a1.v.has('r') || a1.i.has('r') || a1.i.has('c')).toBe(false);

    // 2. A battery straight across an inductor (no R): the current ramps as V t / L. Real.
    //    Hand calc: 5 V, 0.1 H, after 5 ms: i = 5 * 0.005 / 0.1 = 0.25 A.
    const vl = [part('v', 'V', [0, 0], [0, 4], 5), part('l', 'L', [0, 0], [0, 4], 0.1), gnd('g', [0, 4]), ...impulse];
    const sim2 = new Simulation(1e-4);
    sim2.step(vl, 50);
    const r2 = sim2.instant(vl);
    expect(Math.abs((r2.elI.l as number) - 0.25) / 0.25).toBeLessThan(5e-3);
    expect(arts(vl, sim2, r2).i.has('l')).toBe(false);
  });

  it('DC: twelve resistors in parallel draw 0.6 A, which is real even with a stuck source nearby', () => {
    // Hand calc: I = 5 V * 12 / 100 ohm = 0.6 A. The old limit used 5 V / R_min = 50 mA.
    const els: CircuitElement[] = [part('v', 'V', [0, 0], [0, 4], 5), gnd('g', [0, 4])];
    for (let k = 1; k <= 12; k++) {
      els.push(part(`r${k}`, 'R', [k, 0], [k, 4], 100));
      els.push(part(`t${k}`, 'W', [k - 1, 0], [k, 0]));
      els.push(part(`b${k}`, 'W', [k - 1, 4], [k, 4]));
    }
    els.push(part('i', 'I', [0, 4], [20, 4], 1e-9), part('s', 'SW', [20, 4], [20, 0], 0, { closed: false }));
    const r = solveCircuit(els);
    const ps = diagnose(els, r);
    expect(codes(ps)).toContain('noPath');
    expect(Math.abs(-(r.elI.v as number) - 0.6) / 0.6).toBeLessThan(5e-3);
    expect(findArtifacts(els, r, ps).i.has('v')).toBe(false);
  });

  it('Time mode flags nodes held up by leakage around a stuck current source', () => {
    // Case found in review: 1 mA source, wire, open switch, 1k, ground, in Time mode. The node between
    // the wire and the switch has no path, so the solver holds it at I / GMIN = 1e-3 / 1e-12 = 1 GV.
    // That value does not depend on the step, so the growth test alone missed it.
    const els = [
      part('i', 'I', [0, 4], [0, 0], 1e-3),
      part('w1', 'W', [0, 0], [2, 0]),
      part('s', 'SW', [2, 0], [4, 0], 0, { closed: false }),
      part('r', 'R', [4, 0], [4, 4], 1000),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
      // A real battery loop on the same board, to check the colors and readings stay real.
      part('v', 'V', [10, 0], [10, 4], 5),
      part('r2', 'R', [10, 0], [14, 0], 1000),
      part('w3', 'W', [14, 0], [14, 4]),
      part('w4', 'W', [14, 4], [10, 4]),
      part('w5', 'W', [10, 4], [0, 4]),
    ];
    const sim = new Simulation(autoDt(els));
    const r = sim.instant(els);
    expect(Math.abs(r.elV.s)).toBeGreaterThan(1e8);
    const art = arts(els, sim, r);
    expect(art.v.has('s')).toBe(true);
    expect(art.v.has('i')).toBe(true);
    // The wire's 0 V is real, so its voltage is not flagged; its current is (nowhere to go).
    // Its ends sit on the stuck node, so the board leaves that node out of the color scale.
    expect(art.v.has('w1')).toBe(false);
    expect(art.i.has('w1')).toBe(true);
    expect(art.nodes.has('0,0')).toBe(true);
    expect(art.nodes.has('2,0')).toBe(true);
    expect(art.nodes.has('0,4')).toBe(false); // ground is real
    // The real loop is untouched: 5 V / 1k = 5 mA.
    expect(art.v.has('r2') || art.i.has('r2') || art.v.has('v')).toBe(false);
    expect(readingsFor(els[7], r, {}, flagsFor(art, 'r2')).current).toBe('5 mA');
  });

  it('a resistor in series with the open switch shows no fake current', () => {
    // Case found in review: 1 mA -> 1k -> open switch -> ground. No current can flow, but the
    // solver splits I between the leaks at the two stuck nodes and showed 0.5 mA in the resistor.
    const els = [
      part('i', 'I', [0, 4], [0, 0], 1e-3),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('s', 'SW', [4, 0], [4, 4], 0, { closed: false }),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    for (const mode of ['dc', 'tran'] as const) {
      const sim = new Simulation(autoDt(els));
      const r = mode === 'dc' ? solveCircuit(els) : sim.instant(els);
      const art = mode === 'dc' ? findArtifacts(els, r, diagnose(els, r)) : arts(els, sim, r);
      expect(art.i.has('r'), mode).toBe(true);
      expect(readingsFor(els[1], r, {}, flagsFor(art, 'r')).current, mode).toBe(NOT_REAL);
    }
  });

  it('a small capacitor spike is caught even with a large capacitor elsewhere on the board', () => {
    // Case found in review: 9 V straight across 1 nF, plus a 1k / 1 mF branch. autoDt = 0.01 s, so
    // h = 1e-8 s and the spike is C V / h = 1e-9 * 9 / 1e-8 = 0.9 A. Dividing the growth by the
    // total capacitance (1 mF) hid it; the smallest capacitance (1 nF) does not.
    const els = [
      part('v', 'V', [0, 0], [0, 4], 9),
      part('c1', 'C', [0, 0], [0, 4], 1e-9),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('c2', 'C', [4, 0], [4, 4], 1e-3),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const sim = new Simulation(autoDt(els));
    const r = sim.instant(els);
    expect(Math.abs((r.elI.c1 as number) - 9e-9 / (sim.dt * 1e-6)) / 0.9).toBeLessThan(5e-3);
    expect(arts(els, sim, r).i.has('c1')).toBe(true);
    expect(arts(els, sim, r).i.has('r')).toBe(false);
  });

  it('the node between two series current sources is stuck in both modes', () => {
    const els = [
      part('i1', 'I', [0, 4], [0, 2], 1e-3),
      part('i2', 'I', [0, 2], [0, 0], 2e-3),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('w', 'W', [4, 0], [4, 4]),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const dc = solveCircuit(els);
    expect(findArtifacts(els, dc, diagnose(els, dc)).nodes.has('0,2')).toBe(true);
    const sim = new Simulation(autoDt(els));
    expect(arts(els, sim, sim.instant(els)).nodes.has('0,2')).toBe(true);
  });

  it('two opposing current sources in parallel circulate current, not "nowhere to go"', () => {
    // i1 pushes 1 mA up, i2 pushes 1 mA down across the same two nodes: net 0 into each node.
    const els = [
      part('i1', 'I', [0, 4], [0, 0], 1e-3),
      part('i2', 'I', [4, 0], [4, 4], 1e-3),
      part('w', 'W', [0, 0], [4, 0]),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const ps = check(els);
    expect(codes(ps)).toEqual(['seriesSources']);
    expect(ps[0].message).toMatch(/equal currents around a loop/);
  });

  it('a current source behind an open switch is not lumped into a series group', () => {
    // Case found in review: i1 and i2 in series with 1k, plus i3 on a branch cut off by switch s.
    const els = [
      part('i1', 'I', [0, 4], [0, 2], 1e-3),
      part('i2', 'I', [0, 2], [0, 0], 1e-3),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('w', 'W', [4, 0], [4, 4]),
      part('w2', 'W', [4, 4], [0, 4]),
      part('i3', 'I', [4, 0], [8, 0], 1e-3),
      part('s', 'SW', [8, 0], [8, 4], 0, { closed: false }),
      part('w3', 'W', [8, 4], [4, 4]),
      gnd('g', [0, 4]),
    ];
    const ps = check(els);
    const series = ps.find((p) => p.code === 'seriesSources')!;
    expect(new Set(series.parts)).toEqual(new Set(['i1', 'i2']));
    const stuck = ps.find((p) => p.code === 'noPath')!;
    expect(stuck.parts).toEqual(['i3']);
    expect(stuck.message).toContain('Check s.');
  });

  it('two current sources in parallel with nothing else are "nowhere to go", not "in series"', () => {
    const els = [
      part('i1', 'I', [0, 4], [0, 0], 1e-3),
      part('i2', 'I', [4, 4], [4, 0], 1e-3),
      part('w', 'W', [0, 0], [4, 0]),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const ps = check(els);
    expect(codes(ps)).toEqual(['noPath']);
    expect(ps[0].message).toMatch(/in parallel with nothing else/);
    expect(new Set(ps[0].parts)).toEqual(new Set(['i1', 'i2']));
  });

  it('two capacitors in parallel are fine', () => {
    const els = [
      part('v', 'V', [0, 0], [0, 4], 5),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('c1', 'C', [4, 0], [4, 4], 1e-6),
      part('w1', 'W', [4, 0], [6, 0]),
      part('c2', 'C', [6, 0], [6, 4], 1e-6),
      part('w2', 'W', [6, 4], [4, 4]),
      part('w3', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    expect(check(els, 'tran')).toEqual([]);
  });

  it('current sources in series are named together, not as "no path"', () => {
    // 1 mA and 1 mA in series with 1k: the loop is complete; only the node between them floats.
    const els = [
      part('i1', 'I', [0, 4], [0, 2], 1e-3),
      part('i2', 'I', [0, 2], [0, 0], 1e-3),
      part('r', 'R', [0, 0], [4, 0], 1000),
      part('w', 'W', [4, 0], [4, 4]),
      part('w2', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    const ps = check(els);
    expect(codes(ps)).toEqual(['seriesSources']);
    expect(new Set(ps[0].parts)).toEqual(new Set(['i1', 'i2']));
    expect(ps[0].message).not.toMatch(/no complete path/);
  });

  it('the "Check" hint names only blockers connected to the stuck source', () => {
    const stuck = [
      part('i', 'I', [0, 4], [0, 0], 1e-3),
      part('s', 'SW', [0, 0], [4, 0], 0, { closed: false }),
      part('r', 'R', [4, 0], [4, 4], 1000),
      part('w', 'W', [4, 4], [0, 4]),
      gnd('g', [0, 4]),
    ];
    // An unrelated open switch in a separate loop. No ground on it: every ground symbol is the
    // same node, so a second ground would connect the two circuits.
    const other = [
      part('v2', 'V', [10, 0], [10, 4], 3),
      part('s2', 'SW', [10, 0], [14, 0], 0, { closed: false }),
      part('r2', 'R', [14, 0], [14, 4], 100),
      part('w2', 'W', [14, 4], [10, 4]),
    ];
    const p = check([...stuck, ...other]).find((x) => x.code === 'noPath')!;
    expect(p.message).toContain('Check s.');
    expect(p.message).not.toContain('s2');
  });
});

describe('fallback', () => {
  it('reports a generic error when the solver fails for an unlisted reason', () => {
    const failed = { ok: false, warnings: [], nodeV: {}, elV: {}, elI: {}, elP: {}, newState: { vC: {}, iL: {} } };
    const ps = diagnose(loop(), failed);
    expect(codes(ps)).toEqual(['unsolved']);
    expect(ps[0].message).toMatch(/Look for a loop of batteries/);
  });

  it('points at the warnings when there are some', () => {
    const failed = { ok: false, warnings: [], nodeV: {}, elV: {}, elI: {}, elP: {}, newState: { vC: {}, iL: {} } };
    const ps = diagnose(loop().filter((e) => e.type !== 'GND'), failed);
    expect(codes(ps)).toEqual(['noGround', 'unsolved']);
    expect(ps[1].message).toMatch(/Fixing the warnings below/);
  });
});
