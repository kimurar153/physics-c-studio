import { describe, expect, it } from 'vitest';
import { E_CHARGE, EPS0, K, M_ALPHA, M_ELECTRON, M_PROTON, MU0 } from '../src/sims/constants';
import { addCharge, MAX_CHARGES, moveCharge, removeCharge, SETUPS } from '../src/sims/electrostatics/setups';
import { clampTo, fmtSmall, makeView } from '../src/sims/view';
import {
  contour,
  enclosedCharge,
  fieldAt,
  fieldLines,
  gaussFlux,
  moveWork,
  patchFlux,
  potentialAt,
  surfaceGap,
  traceLine,
  type Charge,
} from '../src/sims/electrostatics/model';
import { capacitance, plateState, setConnected, type Plates } from '../src/sims/plate-explorer/model';
import { magneticForce, motion, orbitPeriod, orbitRadius } from '../src/sims/charged-particle/model';
import { fieldOfWires, forcePerLength, idealSolenoid, solenoidAxis, wireField } from '../src/sims/wire-field/model';
import { rodState, terminalSpeed, timeConstant, type Rod } from '../src/sims/sliding-rod/model';

/** Within 0.5% of the hand calculation. */
function near(got: number, want: number, what = '') {
  expect(Math.abs(got - want) / Math.abs(want), `${what} got ${got}, want ${want}`).toBeLessThanOrEqual(5e-3);
}

describe('constants', () => {
  it('match the values students use', () => {
    near(K, 8.99e9);
    near(MU0, 4e-7 * Math.PI);
    near(EPS0, 8.85e-12);
  });
});

describe('drawing helpers', () => {
  it('map meters to the drawing with y up, clamp to the view, and show tiny values', () => {
    const v = makeView({ x0: -1, y0: -0.5, x1: 1, y1: 0.5 });
    expect([v.s, v.h]).toEqual([320, 320]);
    expect(v.px({ x: 0, y: 0.5 })).toEqual({ x: 320, y: 0 });
    expect(clampTo({ x: 3, y: -9 }, v.b)).toEqual({ x: 1, y: -0.5 });
    expect([fmtSmall(7.38e-15, 'J'), fmtSmall(0, 'J'), fmtSmall(2e-9, 'J')]).toEqual(['7.38e-15 J', '0 J', '2 nJ']);
  });
});

describe('electrostatics', () => {
  const nC = 1e-9;
  const dipole: Charge[] = [
    { x: -0.1, y: 0, q: 2 * nC },
    { x: 0.1, y: 0, q: -2 * nC },
  ];

  it('one charge: E = kq/r^2 and V = kq/r, pointing away from a positive charge', () => {
    // Hand calc: 5 nC at 0.3 m: E = 8.99e9 * 5e-9 / 0.09 = 499.4 N/C, V = 149.8 V.
    const c = [{ x: 0, y: 0, q: 5 * nC }];
    const e = fieldAt(c, { x: 0, y: 0.3 });
    expect(Math.abs(e.x)).toBeLessThan(1e-9);
    near(e.y, 499.4);
    near(potentialAt(c, { x: 0.3, y: 0 }), 149.8);
  });

  it('dipole on its bisector: E = 2kq a/(a^2 + y^2)^(3/2) toward the negative charge, V = 0', () => {
    // Hand calc, a = 0.1, y = 0.2: r^2 = 0.05, r^3 = 0.01118, E = 2(8.99e9)(2e-9)(0.1)/0.01118 = 321.6 N/C.
    const e = fieldAt(dipole, { x: 0, y: 0.2 });
    near(e.x, 321.6);
    expect(Math.abs(e.y)).toBeLessThan(1e-9);
    expect(Math.abs(potentialAt(dipole, { x: 0, y: 0.2 }))).toBeLessThan(1e-9);
  });

  it('dipole on its axis: the two fields partly cancel', () => {
    // Hand calc at x = 0.3: kq(1/0.4^2 - 1/0.2^2) = 17.98(6.25 - 25) = -337.1 N/C.
    near(fieldAt(dipole, { x: 0.3, y: 0 }).x, -337.1);
    // V = kq(1/0.4 - 1/0.2) = 17.98(-2.5) = -44.95 V.
    near(potentialAt(dipole, { x: 0.3, y: 0 }), -44.95);
  });

  it('E is minus the slope of V everywhere', () => {
    const cs = [...dipole, { x: 0.05, y: 0.15, q: 3 * nC }];
    for (const p of [{ x: 0.2, y: -0.1 }, { x: -0.25, y: 0.2 }, { x: 0, y: -0.3 }]) {
      const h = 1e-5;
      const e = fieldAt(cs, p);
      near(e.x, -(potentialAt(cs, { x: p.x + h, y: p.y }) - potentialAt(cs, { x: p.x - h, y: p.y })) / (2 * h));
      near(e.y, -(potentialAt(cs, { x: p.x, y: p.y + h }) - potentialAt(cs, { x: p.x, y: p.y - h })) / (2 * h));
    }
  });

  const box = { x0: -1, y0: -1, x1: 1, y1: 1 };

  it('field lines follow E, leave positive charges, and end on negative ones', () => {
    const lines = fieldLines(dipole, box, 0.005, 16, 2 * nC);
    const from = lines.filter((l) => l[0].x === -0.1 && l[0].y === 0);
    expect(from).toHaveLength(16);
    // By symmetry as many lines arrive at -2 nC as leave +2 nC, counting those that come back in
    // from outside the box. Every line touches a charge.
    const into = lines.filter((l) => l.at(-1)!.x === 0.1 && l.at(-1)!.y === 0);
    expect(into).toHaveLength(16);
    expect(new Set([...from, ...into]).size).toBe(lines.length);
    for (const line of lines) {
      const i = Math.floor(line.length / 2);
      const e = fieldAt(dipole, line[i]);
      const d = { x: line[i + 1].x - line[i - 1].x, y: line[i + 1].y - line[i - 1].y };
      const cos = (e.x * d.x + e.y * d.y) / (Math.hypot(e.x, e.y) * Math.hypot(d.x, d.y));
      expect(cos).toBeGreaterThan(0.999);
    }
    // Lines that stay in the box all end on the negative charge.
    const ended = lines.filter((l) => l.at(-1)!.x === 0.1 && l.at(-1)!.y === 0);
    expect(ended.length).toBeGreaterThan(8);
  });

  it('a dipole line satisfies sum q cos(theta) = constant along it', () => {
    // Known invariant of collinear charges: q1 cos(t1) + q2 cos(t2) is the same all along a field line.
    const line = traceLine(dipole, { x: -0.1, y: 0.05 }, 1, box, 0.002);
    const invariant = (p: { x: number; y: number }) =>
      (p.x + 0.1) / Math.hypot(p.x + 0.1, p.y) - (p.x - 0.1) / Math.hypot(p.x - 0.1, p.y);
    const first = invariant(line[0]);
    for (const p of line.slice(0, -4)) expect(Math.abs(invariant(p) - first)).toBeLessThan(0.005);
  });

  it('odd line counts stay off the axis, so no line stops at the null between like charges', () => {
    // Case found in review: two 2.5 nC charges sent a line straight into the point halfway between.
    const like = [{ x: -0.2, y: 0, q: 2.5 * nC }, { x: 0.2, y: 0, q: 2.5 * nC }];
    const lines = fieldLines(like, box, 0.008, 10, nC);
    expect(lines).toHaveLength(50);
    for (const l of lines) expect(Math.hypot(l.at(-1)!.x, l.at(-1)!.y)).toBeGreaterThan(0.9);
  });

  it('work to move a charge slowly is q times the change in V', () => {
    // Hand calc: from x = -0.3 (V = +44.95 V) to x = 0.3 (V = -44.95 V) near the dipole, +1 nC: -89.9 nJ.
    near(moveWork(dipole, nC, { x: -0.3, y: 0 }, { x: 0.3, y: 0 }), -89.9e-9);
  });

  it('charges cannot be stacked, emptied, or added without limit', () => {
    const two = SETUPS.dipole;
    expect(moveCharge(two, 0, { x: 0.2, y: 0.03 })).toBe(two);
    expect(moveCharge(two, 0, { x: 0, y: 0.1 })[0]).toEqual({ x: 0, y: 0.1, q: 2 * nC });
    let many = two;
    for (let k = 0; k < 20; k++) many = addCharge(many);
    expect(many).toHaveLength(MAX_CHARGES);
    for (const a of many) for (const b of many) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.04);
    expect(removeCharge(two, 1)).toEqual([two[0]]);
    expect(removeCharge(SETUPS.single, 0)).toBe(SETUPS.single);
  });

  it('a net negative set draws lines into its negative charges, still along E', () => {
    const lines = fieldLines([{ x: 0, y: 0, q: -1 * nC }], box, 0.01, 8, nC);
    expect(lines).toHaveLength(8);
    for (const l of lines) expect(l.at(-1)).toEqual({ x: 0, y: 0 });
  });

  it('equipotentials of one charge are circles of radius kq/V', () => {
    // Hand calc: 5 nC at V = 100 V: r = 44.94/100 = 0.4494 m.
    const c = [{ x: 0.02, y: 0.03, q: 5 * nC }];
    const segs = contour((p) => potentialAt(c, p), 100, box, 120);
    expect(segs.length).toBeGreaterThan(50);
    for (const [a, b] of segs) for (const p of [a, b]) near(Math.hypot(p.x - 0.02, p.y - 0.03), 0.4494);
  });

  it('flux is q/eps0 for enclosed charge and 0 for charge outside, however it is placed', () => {
    // Hand calc: 2 nC / 8.854e-12 = 225.9 N m^2/C.
    const s = { x: 0, y: 0, r: 0.5 };
    const inCentre = [{ x: 0, y: 0, q: 2 * nC }];
    const offCentre = [{ x: 0.3, y: -0.1, q: 2 * nC }];
    const outside = [{ x: 0.8, y: 0.2, q: 2 * nC }];
    near(gaussFlux(inCentre, s), 225.9);
    near(patchFlux(inCentre, s), 225.9);
    near(patchFlux(offCentre, s), 225.9);
    expect(gaussFlux(outside, s)).toBe(0);
    expect(Math.abs(patchFlux(outside, s))).toBeLessThan(225.9 * 5e-3);
    expect(enclosedCharge([...offCentre, ...outside, ...dipole], s)).toBeCloseTo(2 * nC, 20);
    near(patchFlux([...offCentre, ...outside, ...dipole], s), 225.9);
    // The gap the UI requires before it trusts the patch sum.
    const edge = [{ x: 0.5 * 0.9, y: 0, q: 2 * nC }];
    near(surfaceGap(edge, s), 0.1);
    near(patchFlux(edge, s), 225.9);
  });
});

describe('parallel plates', () => {
  const base: Plates = { area: 0.02, gap: 1e-3, kappa: 1, connected: true, battery: 12, heldCharge: 0 };

  it('C, Q, E, and U for a vacuum gap', () => {
    // Hand calc: C = 8.854e-12 * 0.02 / 1e-3 = 177.1 pF, Q = 2.125 nC, E = 12 kV/m, U = 12.75 nJ.
    const s = plateState(base);
    near(s.C, 177.1e-12);
    near(s.Q, 2.125e-9);
    near(s.E, 12e3);
    near(s.U, 12.75e-9);
    // Energy density times volume is the same energy.
    near(s.u * base.area * base.gap, s.U);
  });

  it('battery connected: doubling the gap halves C, Q, and U', () => {
    const s = plateState({ ...base, gap: 2e-3 });
    near(s.C, 88.54e-12);
    near(s.Q, 1.0625e-9);
    near(s.E, 6e3);
    near(s.U, 6.375e-9);
  });

  it('battery disconnected: Q stays, so doubling the gap doubles V and U and keeps E', () => {
    const off = setConnected(base, false);
    const s = plateState({ ...off, gap: 2e-3 });
    near(s.Q, 2.125e-9);
    near(s.V, 24);
    near(s.E, 12e3);
    near(s.U, 25.5e-9);
  });

  it('a dielectric raises C; disconnected, it lowers V, E, and U by kappa', () => {
    near(capacitance({ ...base, kappa: 3 }), 531.3e-12);
    const s = plateState({ ...setConnected(base, false), kappa: 3 });
    near(s.V, 4);
    near(s.E, 4e3);
    near(s.U, 4.25e-9);
    near(s.u * base.area * base.gap, s.U);
    // Reconnecting brings the plates back to 12 V with three times the charge.
    near(plateState(setConnected({ ...setConnected(base, false), kappa: 3 }, true)).Q, 6.375e-9);
  });
});

describe('charged particle in a magnetic field', () => {
  // Hand calc, proton at 5e5 m/s in 0.05 T: r = 1.6726e-27(5e5)/(1.602e-19(0.05)) = 0.1044 m,
  // T = 2 pi (1.6726e-27)/(1.602e-19(0.05)) = 1.312 us, F = 1.602e-19(5e5)(0.05) = 4.005e-15 N.
  const p = { q: E_CHARGE, m: M_PROTON, v: 5e5, B: 0.05 };

  it('radius, period, and force', () => {
    near(orbitRadius(p), 0.1044);
    near(orbitPeriod(p), 1.312e-6);
    near(magneticForce(p), 4.005e-15);
    near(orbitPeriod({ ...p, v: 1e6 }), 1.312e-6);
    near(orbitRadius({ ...p, v: 1e6 }), 0.2088);
  });

  it('electron and alpha radii', () => {
    // Hand calc at 5e5 m/s, 0.05 T: electron 9.109e-31(5e5)/(1.602e-19(0.05)) = 56.86 um;
    // alpha 6.645e-27(5e5)/(3.204e-19(0.05)) = 0.2074 m, about twice the proton's.
    near(orbitRadius({ ...p, q: -E_CHARGE, m: M_ELECTRON }), 56.86e-6);
    near(orbitRadius({ ...p, q: 2 * E_CHARGE, m: M_ALPHA }), 0.2074);
  });

  it('a positive charge moving right in a field out of the page is pushed down', () => {
    // F = q v x B: x cross z is -y. A quarter period later it moves straight down.
    const quarter = motion(p, orbitPeriod(p) / 4);
    near(quarter.x, 0.1044);
    near(quarter.y, -0.1044);
    near(quarter.vy, -5e5);
    expect(motion({ ...p, q: -p.q }, 1e-8).y).toBeGreaterThan(0);
    expect(motion({ ...p, B: -p.B }, 1e-8).y).toBeGreaterThan(0);
  });

  it('keeps its speed and closes its orbit after 1000 turns', () => {
    const T = orbitPeriod(p);
    const s = motion(p, 1000 * T);
    expect(Math.hypot(s.x, s.y)).toBeLessThan(1e-6 * orbitRadius(p));
    expect(Math.hypot(s.vx, s.vy)).toBeCloseTo(5e5, 3);
  });

  it('obeys m a = q v x B at any moment, and goes straight with no field', () => {
    const t = 3.3e-7;
    const h = 1e-12;
    const [a, b] = [motion(p, t - h), motion(p, t + h)];
    const now = motion(p, t);
    near((p.m * (b.vx - a.vx)) / (2 * h), p.q * now.vy * p.B);
    near((p.m * (b.vy - a.vy)) / (2 * h), -p.q * now.vx * p.B);
    expect(motion({ ...p, B: 0 }, 1e-6)).toEqual({ x: 0.5, y: 0, vx: 5e5, vy: 0 });
  });
});

describe('wires and solenoids', () => {
  it('one long wire: mu0 I / 2 pi r, counterclockwise for current out of the page', () => {
    // Hand calc: 10 A at 5 cm: 2e-7(10)/0.05 = 40 uT.
    near(wireField(10, 0.05), 40e-6);
    const b = fieldOfWires([{ x: 0, y: 0, I: 10 }], 0.05, 0);
    near(b.y, 40e-6);
    expect(Math.abs(b.x)).toBeLessThan(1e-15);
  });

  it('two wires: fields cancel midway for equal currents and add for opposite ones', () => {
    const w = (I2: number) => [{ x: -0.05, y: 0, I: 10 }, { x: 0.05, y: 0, I: I2 }];
    expect(Math.abs(fieldOfWires(w(10), 0, 0).y)).toBeLessThan(1e-15);
    near(fieldOfWires(w(-10), 0, 0).y, 80e-6);
  });

  it('force per length attracts parallel currents', () => {
    // Hand calc: 2e-7(10)(10)/0.1 = 0.2 mN/m.
    near(forcePerLength(10, 10, 0.1), 2e-4);
    near(forcePerLength(10, -10, 0.1), -2e-4);
  });

  it('solenoid: mu0 n I inside a long one, half of that at its end', () => {
    // Hand calc: 500 turns, 25 cm, 2 A: n = 2000/m, B = 4 pi e-7 (2000)(2) = 5.027 mT.
    near(idealSolenoid(500, 0.25, 2), 5.027e-3);
    near(solenoidAxis(500, 0.25, 0.005, 2, 0), 5.027e-3);
    near(solenoidAxis(500, 0.25, 0.005, 2, 0.125), 5.027e-3 / 2);
  });

  it('a very short solenoid is a current loop: mu0 N I R^2 / 2 (R^2 + x^2)^(3/2)', () => {
    // Hand calc: N = 1, R = 0.1, I = 5, x = 0.1: 4 pi e-7 (5)(0.01)/(2(0.02)^1.5) = 11.11 uT.
    near(solenoidAxis(1, 1e-4, 0.1, 5, 0.1), 11.11e-6);
  });
});

describe('sliding rod', () => {
  // Hand calc: B = 0.5, L = 0.4, R = 0.2, m = 0.1, F = 0.2: BL = 0.2, (BL)^2 = 0.04,
  // tau = 0.1(0.2)/0.04 = 0.5 s, terminal speed = 0.2(0.2)/0.04 = 1 m/s.
  const rod: Rod = { B: 0.5, L: 0.4, R: 0.2, m: 0.1, F: 0.2, v0: 0 };

  it('EMF = BLv, time constant, and terminal speed', () => {
    near(timeConstant(rod), 0.5);
    near(terminalSpeed(rod), 1);
    const s = rodState(rod, 0.5);
    near(s.v, 1 - Math.exp(-1));
    near(s.emf, 0.2 * 0.63212);
    near(s.I, 0.63212);
    near(s.drag, 0.2 * 0.63212);
  });

  it('settles where the drag balances the pull, and power in equals heat out', () => {
    const s = rodState(rod, 10);
    near(s.v, 1);
    near(s.drag, 0.2);
    near(s.I * s.I * rod.R, rod.F * s.v);
  });

  it('position matches the hand integral', () => {
    // Hand calc: x = vt t - vt tau (1 - e^(-t/tau)) = 1 - 0.5(1 - e^-2) = 0.5677 m at 1 s.
    near(rodState(rod, 1).x, 0.5677);
  });

  it('work in = kinetic energy gained + heat at every moment, pulled or coasting', () => {
    for (const r of [rod, { ...rod, v0: 3 }, { ...rod, F: 0, v0: 2 }]) {
      for (const t of [0.01, 0.3, 1, 5]) {
        const s = rodState(r, t);
        const ke0 = 0.5 * r.m * r.v0 * r.v0;
        expect(Math.abs(s.work - (s.kinetic - ke0 + s.heat))).toBeLessThan(1e-9 + 1e-9 * ke0);
      }
    }
  });

  it('coasting with no pull, it stops after v0 tau and turns all its energy to heat', () => {
    // Hand calc: v0 = 2: distance = 2(0.5) = 1 m, heat = 0.5(0.1)(4) = 0.2 J.
    const s = rodState({ ...rod, F: 0, v0: 2 }, 20);
    near(s.x, 1);
    near(s.heat, 0.2);
    expect(Math.abs(s.v)).toBeLessThan(1e-9);
  });

  it('with no field it just accelerates', () => {
    // Hand calc: a = 0.2/0.1 = 2 m/s^2: v = 4 m/s and x = 4 m at 2 s.
    const s = rodState({ ...rod, B: 0 }, 2);
    near(s.v, 4);
    near(s.x, 4);
    expect([s.emf, s.I, s.heat]).toEqual([0, 0, 0]);
  });
});
